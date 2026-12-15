import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'crypto';
import { DataSource } from 'typeorm';
import { NotificationsService } from '../notifications/notifications.service';
import { User } from '../users/entities/user.entity';
import { PasswordResetToken } from './entities/password-reset-token.entity';

const TOKEN_TTL_MS = 30 * 60 * 1000;
const SALT_ROUNDS = 12;

interface PasswordResetEmailNotifications {
  assertPasswordResetEmailConfigured(): void;
  sendPasswordResetEmail(
    recipientEmail: string,
    recipientName: string,
    resetUrl: string,
  ): Promise<void>;
}

@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly configService: ConfigService,
    @Inject(NotificationsService)
    private readonly notificationsService: PasswordResetEmailNotifications,
  ) {}

  async requestReset(email: string): Promise<void> {
    this.notificationsService.assertPasswordResetEmailConfigured();

    const rawToken = randomBytes(32).toString('base64url');
    const tokenHash = this.hashToken(rawToken);
    const user = await this.dataSource.transaction(async (manager) => {
      const user = await manager
        .getRepository(User)
        .createQueryBuilder('user')
        .setLock('pessimistic_write')
        .where('LOWER(user.email) = LOWER(:email)', { email: email.trim() })
        .andWhere('user.isActive = :isActive', { isActive: true })
        .getOne();

      if (!user) return null;

      const tokensRepository = manager.getRepository(PasswordResetToken);
      await tokensRepository.delete({ userId: user.id });
      await tokensRepository.save(
        tokensRepository.create({
          userId: user.id,
          tokenHash,
          expiresAt: new Date(Date.now() + TOKEN_TTL_MS),
        }),
      );
      return user;
    });

    if (!user) return;

    const resetUrl = new URL(
      this.configService.getOrThrow<string>('PASSWORD_RESET_URL'),
    );
    resetUrl.searchParams.set('token', rawToken);

    try {
      await this.notificationsService.sendPasswordResetEmail(
        user.email,
        user.name,
        resetUrl.toString(),
      );
    } catch (error) {
      this.logger.error(
        'Password reset email delivery failed',
        error instanceof Error ? error.message : String(error),
      );
    }
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    if (Buffer.byteLength(newPassword, 'utf8') > 72) {
      throw new BadRequestException('Password must be 72 UTF-8 bytes or fewer');
    }

    const tokenHash = this.hashToken(token);

    await this.dataSource.transaction(async (manager) => {
      const tokensRepository = manager.getRepository(PasswordResetToken);
      const resetToken = await tokensRepository.findOne({
        where: { tokenHash },
        lock: { mode: 'pessimistic_write' },
      });

      if (!resetToken || resetToken.expiresAt.getTime() <= Date.now()) {
        throw new BadRequestException('Invalid or expired reset token');
      }

      const usersRepository = manager.getRepository(User);
      const user = await usersRepository.findOne({
        where: { id: resetToken.userId, isActive: true },
      });

      if (!user) {
        throw new BadRequestException('Invalid or expired reset token');
      }

      user.passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
      await usersRepository.save(user);
      await tokensRepository.delete({ userId: user.id });
    });
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
