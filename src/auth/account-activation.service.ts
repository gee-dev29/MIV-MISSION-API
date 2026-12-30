import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'crypto';
import { DataSource, EntityManager } from 'typeorm';
import { NotificationsService } from '../notifications/notifications.service';
import { User } from '../users/entities/user.entity';
import { AccountActivationToken } from './entities/account-activation-token.entity';

const TOKEN_TTL_MS = 72 * 60 * 60 * 1000;
const SALT_ROUNDS = 12;

interface ActivationEmailNotifications {
  assertAccountActivationEmailConfigured(): void;
  sendAccountActivationEmail(
    recipientEmail: string,
    recipientName: string,
    activationUrl: string,
  ): Promise<void>;
}

@Injectable()
export class AccountActivationService {
  private readonly logger = new Logger(AccountActivationService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly configService: ConfigService,
    @Inject(NotificationsService)
    private readonly notificationsService: ActivationEmailNotifications,
  ) {}

  async sendActivationEmail(user: {
    id: string;
    email: string;
    name: string;
  }): Promise<void> {
    this.notificationsService.assertAccountActivationEmailConfigured();

    const rawToken = randomBytes(32).toString('base64url');
    const tokenHash = this.hashToken(rawToken);

    await this.dataSource.transaction(async (manager) => {
      const tokensRepository = manager.getRepository(AccountActivationToken);
      await tokensRepository.delete({ userId: user.id });
      await tokensRepository.save(
        tokensRepository.create({
          userId: user.id,
          tokenHash,
          expiresAt: new Date(Date.now() + TOKEN_TTL_MS),
        }),
      );
    });

    const activationUrl = new URL(
      this.configService.getOrThrow<string>('ACCOUNT_ACTIVATION_URL'),
    );
    activationUrl.searchParams.set('token', rawToken);

    try {
      await this.notificationsService.sendAccountActivationEmail(
        user.email,
        user.name,
        activationUrl.toString(),
      );
    } catch (error) {
      this.logger.error(
        'Account activation email delivery failed',
        error instanceof Error ? error.message : String(error),
      );
    }
  }

  async getActivationDetails(
    token: string,
  ): Promise<{ name: string; email: string }> {
    const user = await this.findUserByToken(token);
    return { name: user.name, email: user.email };
  }

  async activate(token: string, newPassword: string): Promise<User> {
    if (Buffer.byteLength(newPassword, 'utf8') > 72) {
      throw new BadRequestException('Password must be 72 UTF-8 bytes or fewer');
    }

    return this.dataSource.transaction(async (manager) => {
      const user = await this.findUserByToken(token, manager);
      const usersRepository = manager.getRepository(User);
      user.passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
      user.isActive = true;
      await usersRepository.save(user);

      const tokensRepository = manager.getRepository(AccountActivationToken);
      await tokensRepository.delete({ userId: user.id });
      return user;
    });
  }

  private async findUserByToken(
    token: string,
    manager?: EntityManager,
  ): Promise<User> {
    const tokenHash = this.hashToken(token);
    const tokensRepository = manager
      ? manager.getRepository(AccountActivationToken)
      : this.dataSource.getRepository(AccountActivationToken);
    const activationToken = await tokensRepository.findOne({
      where: { tokenHash },
    });

    if (!activationToken || activationToken.expiresAt.getTime() <= Date.now()) {
      throw new BadRequestException('Invalid or expired activation token');
    }

    const usersRepository = manager
      ? manager.getRepository(User)
      : this.dataSource.getRepository(User);
    const user = await usersRepository.findOne({
      where: { id: activationToken.userId },
    });
    if (!user) {
      throw new BadRequestException('Invalid or expired activation token');
    }
    return user;
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
