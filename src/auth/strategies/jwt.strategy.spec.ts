import { ConfigService } from '@nestjs/config';
import { UnauthorizedException } from '@nestjs/common';
import { AuthenticatedUser, UsersService } from '../../users/users.service';
import { JwtStrategy } from './jwt.strategy';

describe('JwtStrategy.validate', () => {
  const authenticatedMissionary: AuthenticatedUser = {
    id: 'user-1',
    email: 'missionary@example.com',
    missionaryId: 'missionary-1',
    permissions: ['family_members.create'],
    roleNames: ['Missionary'],
  };

  it('accepts a JWT whose missionary id matches the linked profile', async () => {
    const usersService = {
      findForAuthentication: jest
        .fn()
        .mockResolvedValue(authenticatedMissionary),
    };
    const strategy = new JwtStrategy(
      {
        get: jest.fn().mockReturnValue('test-secret'),
      } as unknown as ConfigService,
      usersService as unknown as UsersService,
    );

    await expect(
      strategy.validate({
        sub: 'user-1',
        missionaryId: 'missionary-1',
      }),
    ).resolves.toEqual(authenticatedMissionary);
  });

  it('rejects a JWT with a stale or mismatched missionary id', async () => {
    const usersService = {
      findForAuthentication: jest
        .fn()
        .mockResolvedValue(authenticatedMissionary),
    };
    const strategy = new JwtStrategy(
      {
        get: jest.fn().mockReturnValue('test-secret'),
      } as unknown as ConfigService,
      usersService as unknown as UsersService,
    );

    await expect(
      strategy.validate({
        sub: 'user-1',
        missionaryId: 'another-missionary',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
