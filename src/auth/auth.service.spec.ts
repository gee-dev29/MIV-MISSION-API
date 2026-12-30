import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { PasswordResetService } from './password-reset.service';
import { AccountActivationService } from './account-activation.service';
import { UsersService } from '../users/users.service';
import { User } from '../users/entities/user.entity';

describe('AuthService.login', () => {
  it('includes the linked missionary profile id in the JWT and response', async () => {
    const user = Object.assign(new User(), {
      id: 'user-1',
      email: 'missionary@example.com',
      name: 'Jane Missionary',
      missionaryId: 'missionary-1',
      roles: [{ name: 'Missionary' }],
    });
    const usersService = {
      validateCredentials: jest
        .fn<Promise<User | null>, [string, string]>()
        .mockResolvedValue(user),
    };
    const jwtService = {
      signAsync: jest.fn().mockResolvedValue('access-token'),
    };
    const passwordResetService = {
      requestReset: jest.fn(),
      resetPassword: jest.fn(),
    };
    const accountActivationService = {
      sendActivationEmail: jest.fn(),
      getActivationDetails: jest.fn(),
      activate: jest.fn(),
    };
    const authService = new AuthService(
      usersService as unknown as UsersService,
      jwtService as unknown as JwtService,
      passwordResetService as unknown as PasswordResetService,
      accountActivationService as unknown as AccountActivationService,
    );

    const result = await authService.login({
      email: user.email,
      password: 'StrongPass123!',
    });

    expect(jwtService.signAsync).toHaveBeenCalledWith({
      sub: user.id,
      missionaryId: user.missionaryId,
    });
    expect(result.user).not.toHaveProperty('missionaryId');
  });
});
