import { ConflictException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Missionary } from '../missionaries/entities/missionary.entity';
import { Role } from '../roles/entities/role.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { User } from './entities/user.entity';
import { UsersService } from './users.service';

describe('UsersService.registerMissionary', () => {
  let service: UsersService;
  let savedUser: User | null;
  let savedMissionary: Missionary | null;
  let userRepository: {
    findOne: jest.Mock;
    find: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
  };
  let missionaryRepository: {
    findOne: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
  };
  let roleRepository: { findOne: jest.Mock };
  let dataSource: { transaction: jest.Mock };
  let notificationsService: { sendWelcomeEmail: jest.Mock };

  beforeEach(async () => {
    savedUser = null;
    savedMissionary = null;

    const missionaryRole = Object.assign(new Role(), {
      id: 'role-1',
      name: 'Missionary',
    });

    userRepository = {
      findOne: jest.fn(
        ({ where }: { where: { id?: string; email?: string } }) =>
          Promise.resolve(where.id ? savedUser : null),
      ),
      find: jest.fn(),
      create: jest.fn((value: Partial<User>) => value),
      save: jest.fn((value: Partial<User>) => {
        savedUser = Object.assign(new User(), value, {
          id: 'user-1',
          createdAt: new Date(),
          updatedAt: new Date(),
        });
        return Promise.resolve(savedUser);
      }),
    };
    missionaryRepository = {
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn((value: Partial<Missionary>) => value),
      save: jest.fn((value: Partial<Missionary>) => {
        savedMissionary = Object.assign(new Missionary(), value, {
          id: 'missionary-1',
        });
        return Promise.resolve(savedMissionary);
      }),
    };
    roleRepository = {
      findOne: jest.fn().mockResolvedValue(missionaryRole),
    };
    notificationsService = {
      sendWelcomeEmail: jest.fn().mockResolvedValue(undefined),
    };

    const transactionManager = {
      getRepository: (entity: unknown) => {
        if (entity === User) return userRepository;
        if (entity === Missionary) return missionaryRepository;
        if (entity === Role) return roleRepository;
        throw new Error('Unexpected repository requested');
      },
    };
    dataSource = {
      transaction: jest.fn(
        (callback: (manager: typeof transactionManager) => unknown) =>
          callback(transactionManager),
      ),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: getRepositoryToken(User),
          useValue: userRepository,
        },
        { provide: DataSource, useValue: dataSource },
        { provide: NotificationsService, useValue: notificationsService },
      ],
    }).compile();

    service = moduleRef.get(UsersService);
  });

  it('creates a missionary account and profile without assigning a field', async () => {
    const result = await service.registerMissionary({
      fullName: '  Jane Doe ',
      email: 'jane@example.com',
      password: 'StrongPass123!',
      photoUrl: 'https://example.com/jane.jpg',
    });

    expect(result).toEqual(
      expect.objectContaining({
        id: 'user-1',
        email: 'jane@example.com',
        name: 'Jane Doe',
        photoUrl: 'https://example.com/jane.jpg',
        missionaryId: 'missionary-1',
        roles: [expect.objectContaining({ name: 'Missionary' })],
      }),
    );
    expect(savedMissionary?.photoUrl).toBe('https://example.com/jane.jpg');
    expect(savedMissionary?.missionFieldId).toBeNull();
    expect(savedMissionary?.assignedAt).toBeNull();
    expect(savedUser?.missionaryId).toBe('missionary-1');
    expect(notificationsService.sendWelcomeEmail).toHaveBeenCalledWith(
      'jane@example.com',
      'Jane Doe',
      ['Missionary'],
      'StrongPass123!',
    );
  });

  it('rejects an email that already has an account', async () => {
    userRepository.findOne.mockResolvedValue(
      Object.assign(new User(), { id: 'existing-user' }),
    );

    await expect(
      service.registerMissionary({
        fullName: 'Jane Doe',
        email: 'jane@example.com',
        password: 'StrongPass123!',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(dataSource.transaction).not.toHaveBeenCalled();
  });
});
