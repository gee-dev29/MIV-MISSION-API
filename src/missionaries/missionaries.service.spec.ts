import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Missionary } from './entities/missionary.entity';
import { MissionaryPosting } from './entities/missionary-posting.entity';
import { MissionariesService } from './missionaries.service';
import { MissionField } from '../mission-fields/entities/mission-field.entity';
import { User } from '../users/entities/user.entity';
import { NotificationsService } from '../notifications/notifications.service';

describe('MissionariesService posting history', () => {
  let service: MissionariesService;
  let missionariesRepository: {
    create: jest.Mock;
    findOne: jest.Mock;
    save: jest.Mock;
  };
  let postingsRepository: { findOne: jest.Mock; save: jest.Mock };
  let missionFieldsRepository: { findOne: jest.Mock };
  let usersRepository: { findOne: jest.Mock };
  let notificationsService: {
    assertEmailDeliveryConfigured: jest.Mock;
    sendMissionaryAssignmentNotice: jest.Mock;
  };
  let dataSource: { transaction: jest.Mock };

  beforeEach(async () => {
    missionariesRepository = {
      create: jest.fn((entity: Partial<Missionary>) => entity),
      findOne: jest.fn(),
      save: jest.fn((entity: Partial<Missionary>) => ({
        ...entity,
        id: entity.id ?? 'missionary-1',
      })),
    };
    postingsRepository = {
      findOne: jest.fn(),
      save: jest.fn((entity: Partial<MissionaryPosting>) => entity),
    };
    missionFieldsRepository = {
      findOne: jest.fn().mockResolvedValue({
        id: 'field-1',
        name: 'Hope Community Mission',
        country: 'Ghana',
        region: 'Northern Region',
        city: 'Tamale',
        population: 25000,
        denomination: 'The Redemption Faith Church',
        foundedAt: new Date('2020-03-15T00:00:00.000Z'),
        status: 'active',
        verificationStatus: 'verified',
        description: 'Serving the local community.',
        photoUrls: ['https://example.com/field.jpg'],
        contactEmail: 'field@example.org',
      }),
    };
    usersRepository = {
      findOne: jest.fn(({ where }: { where: Record<string, unknown> }) =>
        Promise.resolve(
          'missionaryId' in where
            ? {
                email: 'ada@example.com',
                isActive: true,
              }
            : {
                id: 'admin-1',
                name: 'Admin Example',
                email: 'admin@example.org',
                isActive: true,
                roles: [{ name: 'Super administrator' }],
              },
        ),
      ),
    };
    notificationsService = {
      assertEmailDeliveryConfigured: jest.fn(),
      sendMissionaryAssignmentNotice: jest.fn().mockResolvedValue(undefined),
    };
    const transactionManager = {
      getRepository: jest.fn(
        (
          entity:
            | typeof Missionary
            | typeof MissionaryPosting
            | typeof MissionField
            | typeof User,
        ) => {
          if (entity === Missionary) return missionariesRepository;
          if (entity === MissionaryPosting) return postingsRepository;
          if (entity === MissionField) return missionFieldsRepository;
          return usersRepository;
        },
      ),
    };
    dataSource = {
      transaction: jest.fn(
        (callback: (manager: typeof transactionManager) => unknown) =>
          callback(transactionManager),
      ),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        MissionariesService,
        {
          provide: getRepositoryToken(Missionary),
          useValue: missionariesRepository,
        },
        { provide: DataSource, useValue: dataSource },
        { provide: NotificationsService, useValue: notificationsService },
      ],
    }).compile();

    service = moduleRef.get(MissionariesService);
  });

  it('creates an active posting when an admin assigns a self-registered missionary', async () => {
    const missionary = {
      id: 'missionary-1',
      fullName: 'Ada Missionary',
      email: 'ada@example.com',
      missionFieldId: null,
      assignedAt: null,
    };
    missionariesRepository.findOne.mockResolvedValue(missionary);
    postingsRepository.findOne.mockResolvedValue(null);

    await service.update(
      'missionary-1',
      {
        missionFieldId: 'field-1',
        assignedAt: '2025-03-10',
      },
      'admin-1',
    );

    expect(postingsRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        missionaryId: 'missionary-1',
        missionaryName: 'Ada Missionary',
        missionFieldId: 'field-1',
        startedAt: new Date('2025-03-10T00:00:00.000Z'),
        endedAt: null,
      }),
    );
  });

  it('closes the old posting and opens a new one when a missionary is reassigned', async () => {
    const missionary = {
      id: 'missionary-1',
      fullName: 'Ada Missionary',
      email: 'ada@example.com',
      missionFieldId: 'field-1',
      assignedAt: new Date('2025-01-01T00:00:00.000Z'),
    };
    const currentPosting = {
      id: 'posting-1',
      missionaryId: missionary.id,
      missionaryName: missionary.fullName,
      missionFieldId: 'field-1',
      startedAt: new Date('2025-01-01T00:00:00.000Z'),
      endedAt: null,
    };
    missionariesRepository.findOne.mockResolvedValue(missionary);
    postingsRepository.findOne.mockResolvedValue(currentPosting);

    await service.update(
      'missionary-1',
      {
        missionFieldId: 'field-2',
        assignedAt: '2025-06-01',
      },
      'admin-1',
    );

    expect(postingsRepository.save).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        id: 'posting-1',
        endedAt: new Date('2025-06-01T00:00:00.000Z'),
      }),
    );
    expect(postingsRepository.save).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        missionaryId: 'missionary-1',
        missionFieldId: 'field-2',
        startedAt: new Date('2025-06-01T00:00:00.000Z'),
        endedAt: null,
      }),
    );
  });

  it('emails the linked missionary account after a field assignment', async () => {
    const missionary = {
      id: 'missionary-1',
      fullName: 'Ada Missionary',
      email: 'profile@example.com',
      missionFieldId: null,
      assignedAt: null,
    };
    missionariesRepository.findOne.mockResolvedValue(missionary);
    postingsRepository.findOne.mockResolvedValue(null);

    await service.update(
      'missionary-1',
      {
        missionFieldId: 'field-1',
        assignedAt: '2025-03-10',
      },
      'admin-1',
    );

    expect(
      notificationsService.assertEmailDeliveryConfigured,
    ).toHaveBeenCalled();
    expect(
      notificationsService.sendMissionaryAssignmentNotice,
    ).toHaveBeenCalledWith(
      'ada@example.com',
      'Ada Missionary',
      expect.objectContaining({
        name: 'Hope Community Mission',
        country: 'Ghana',
        region: 'Northern Region',
        city: 'Tamale',
        contactEmail: 'field@example.org',
      }),
      new Date('2025-03-10T00:00:00.000Z'),
      {
        name: 'Admin Example',
        email: 'admin@example.org',
        roles: ['Super administrator'],
      },
    );
  });

  it('findMe resolves the missionary profile from the authenticated user', async () => {
    const missionary = { id: 'missionary-1', fullName: 'Ada Missionary' };
    missionariesRepository.findOne.mockResolvedValue(missionary);

    const result = await service.findMe({
      id: 'user-1',
      email: 'ada@example.com',
      missionaryId: 'missionary-1',
      permissions: [],
      roleNames: ['Missionary'],
    });

    expect(result).toBe(missionary);
    expect(missionariesRepository.findOne).toHaveBeenCalledWith({
      where: { id: 'missionary-1' },
      relations: { familyMembers: true, missionField: true },
    });
  });

  it('findMe rejects users without a linked missionary profile', async () => {
    await expect(
      service.findMe({
        id: 'user-1',
        email: 'admin@example.org',
        missionaryId: null,
        permissions: [],
        roleNames: ['Super administrator'],
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(missionariesRepository.findOne).not.toHaveBeenCalled();
  });
});
