import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { DataSource, EntityManager, FindOneOptions } from 'typeorm';
import { createHash } from 'crypto';
import { NotificationsService } from '../notifications/notifications.service';
import { User } from '../users/entities/user.entity';
import { PasswordResetToken } from './entities/password-reset-token.entity';
import { PasswordResetService } from './password-reset.service';

jest.mock('bcrypt', () => ({
  hash: jest.fn().mockResolvedValue('new-password-hash'),
}));

describe('PasswordResetService', () => {
  let service: PasswordResetService;
  let userQueryBuilder: {
    setLock: jest.Mock;
    where: jest.Mock;
    andWhere: jest.Mock;
    getOne: jest.Mock<Promise<User | null>, []>;
  };
  let usersRepository: {
    createQueryBuilder: jest.Mock;
    findOne: jest.Mock<Promise<User | null>, [FindOneOptions<User>]>;
    save: jest.Mock<Promise<User>, [User]>;
  };
  let tokensRepository: {
    create: jest.Mock<
      Partial<PasswordResetToken>,
      [Partial<PasswordResetToken>]
    >;
    delete: jest.Mock;
    findOne: jest.Mock<
      Promise<PasswordResetToken | null>,
      [FindOneOptions<PasswordResetToken>]
    >;
    save: jest.Mock<
      Promise<Partial<PasswordResetToken>>,
      [Partial<PasswordResetToken>]
    >;
  };
  let notificationsService: {
    assertPasswordResetEmailConfigured: jest.Mock<void, []>;
    sendPasswordResetEmail: jest.Mock<Promise<void>, [string, string, string]>;
  };

  beforeEach(async () => {
    userQueryBuilder = {
      setLock: jest.fn(),
      where: jest.fn(),
      andWhere: jest.fn(),
      getOne: jest.fn<Promise<User | null>, []>(),
    };
    userQueryBuilder.setLock.mockReturnValue(userQueryBuilder);
    userQueryBuilder.where.mockReturnValue(userQueryBuilder);
    userQueryBuilder.andWhere.mockReturnValue(userQueryBuilder);

    usersRepository = {
      createQueryBuilder: jest.fn().mockReturnValue(userQueryBuilder),
      findOne: jest.fn<Promise<User | null>, [FindOneOptions<User>]>(),
      save: jest.fn<Promise<User>, [User]>(),
    };
    tokensRepository = {
      create: jest.fn((value: Partial<PasswordResetToken>) => value),
      delete: jest.fn(),
      findOne: jest.fn<
        Promise<PasswordResetToken | null>,
        [FindOneOptions<PasswordResetToken>]
      >(),
      save: jest.fn((value: Partial<PasswordResetToken>) =>
        Promise.resolve(value),
      ),
    };

    const manager = {
      getRepository: jest.fn(
        (entity: typeof User | typeof PasswordResetToken) =>
          entity === User ? usersRepository : tokensRepository,
      ),
    } as unknown as EntityManager;
    const dataSource = {
      transaction: jest.fn(
        <T>(callback: (manager: EntityManager) => Promise<T>) =>
          callback(manager),
      ),
    } as unknown as DataSource;
    const configService = {
      get: jest.fn((key: string) =>
        key === 'PASSWORD_RESET_URL'
          ? 'https://app.example.com/reset-password'
          : undefined,
      ),
      getOrThrow: jest.fn(() => 'https://app.example.com/reset-password'),
    };
    notificationsService = {
      assertPasswordResetEmailConfigured: jest.fn<void, []>(),
      sendPasswordResetEmail: jest
        .fn<Promise<void>, [string, string, string]>()
        .mockResolvedValue(undefined),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        PasswordResetService,
        { provide: DataSource, useValue: dataSource },
        { provide: ConfigService, useValue: configService },
        { provide: NotificationsService, useValue: notificationsService },
      ],
    }).compile();

    service = moduleRef.get(PasswordResetService);
  });

  it('stores only a token hash and emails the reset link for an active account', async () => {
    userQueryBuilder.getOne.mockResolvedValue(
      Object.assign(new User(), {
        id: 'user-1',
        email: 'jane@example.com',
        name: 'Jane Doe',
      }),
    );

    await service.requestReset('jane@example.com');

    const savedToken = tokensRepository.save.mock.calls[0]?.[0];
    const emailCall = notificationsService.sendPasswordResetEmail.mock.calls[0];
    expect(savedToken?.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(emailCall?.[0]).toBe('jane@example.com');
    expect(emailCall?.[1]).toBe('Jane Doe');

    const rawToken = new URL(emailCall?.[2] ?? '').searchParams.get('token');
    expect(rawToken).toBeTruthy();
    expect(savedToken?.tokenHash).toBe(
      createHash('sha256')
        .update(rawToken ?? '')
        .digest('hex'),
    );
    expect(
      notificationsService.assertPasswordResetEmailConfigured,
    ).toHaveBeenCalled();
  });

  it('does not disclose or send mail for an unknown account', async () => {
    userQueryBuilder.getOne.mockResolvedValue(null);

    await expect(
      service.requestReset('unknown@example.com'),
    ).resolves.toBeUndefined();

    expect(tokensRepository.save).not.toHaveBeenCalled();
    expect(notificationsService.sendPasswordResetEmail).not.toHaveBeenCalled();
  });

  it('changes the password and invalidates all reset tokens', async () => {
    const resetToken = Object.assign(new PasswordResetToken(), {
      userId: 'user-1',
      expiresAt: new Date(Date.now() + 60_000),
    });
    const user = Object.assign(new User(), {
      id: 'user-1',
      isActive: true,
      passwordHash: 'old-password-hash',
    });
    tokensRepository.findOne.mockResolvedValue(resetToken);
    usersRepository.findOne.mockResolvedValue(user);
    usersRepository.save.mockResolvedValue(user);

    await service.resetPassword('a'.repeat(43), 'NewStrongPass123!');

    expect(user.passwordHash).toBe('new-password-hash');
    expect(tokensRepository.delete).toHaveBeenCalledWith({ userId: 'user-1' });
  });

  it('rejects expired reset tokens without changing the password', async () => {
    tokensRepository.findOne.mockResolvedValue(
      Object.assign(new PasswordResetToken(), {
        userId: 'user-1',
        expiresAt: new Date(Date.now() - 1),
      }),
    );

    await expect(
      service.resetPassword('a'.repeat(43), 'NewStrongPass123!'),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(usersRepository.save).not.toHaveBeenCalled();
  });

  it('rejects passwords that exceed bcrypt’s UTF-8 byte limit', async () => {
    await expect(
      service.resetPassword('a'.repeat(43), '\u00e9'.repeat(37)),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(tokensRepository.findOne).not.toHaveBeenCalled();
  });
});
