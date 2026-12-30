import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { AuthResponseDto } from './dto/auth-response.dto';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import type { MissionarySignupDto } from './dto/missionary-signup.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { PasswordResetService } from './password-reset.service';
import { AccountActivationService } from './account-activation.service';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly passwordResetService: PasswordResetService,
    private readonly accountActivationService: AccountActivationService,
  ) {}

  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const user = await this.usersService.validateCredentials(
      dto.email,
      dto.password,
    );
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      missionaryId: user.missionaryId,
    });

    return {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        photoUrl: user.photoUrl ?? null,
        roles: user.roles.map(({ name }) => ({ name })),
      },
    };
  }

  async registerMissionary(dto: MissionarySignupDto): Promise<AuthResponseDto> {
    const user = await this.usersService.registerMissionary(dto);

    if (!dto.password) {
      try {
        await this.accountActivationService.sendActivationEmail(user);
      } catch (error) {
        this.logger.error(
          'Failed to send missionary account activation email',
          error instanceof Error ? error.message : String(error),
        );
      }
    }

    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      missionaryId: user.missionaryId,
    });

    return {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        photoUrl: user.photoUrl ?? null,
        roles: user.roles.map(({ name }) => ({ name })),
      },
    };
  }

  getActivationDetails(token: string) {
    return this.accountActivationService.getActivationDetails(token);
  }

  async activate(dto: ResetPasswordDto): Promise<AuthResponseDto> {
    const user = await this.accountActivationService.activate(
      dto.token,
      dto.newPassword,
    );
    const profile = await this.usersService.findById(user.id);
    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      missionaryId: user.missionaryId,
    });

    return {
      accessToken,
      user: {
        id: profile.id,
        email: profile.email,
        name: profile.name,
        photoUrl: profile.photoUrl,
        roles: profile.roles.map(({ name }) => ({ name })),
      },
    };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    await this.passwordResetService.requestReset(dto.email);
    return {
      message:
        'If an account exists for this email, password reset instructions will be sent.',
    };
  }

  async resetPassword(dto: ResetPasswordDto) {
    await this.passwordResetService.resetPassword(dto.token, dto.newPassword);
    return { message: 'Password has been reset successfully.' };
  }
}
