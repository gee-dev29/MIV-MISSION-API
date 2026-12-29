import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { AuthResponseDto } from './dto/auth-response.dto';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import type { MissionarySignupDto } from './dto/missionary-signup.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { PasswordResetService } from './password-reset.service';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly passwordResetService: PasswordResetService,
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
        await this.passwordResetService.requestReset(user.email);
      } catch (error) {
        this.logger.error(
          'Failed to send missionary password setup email',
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
