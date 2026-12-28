import {
  BadRequestException,
  forwardRef,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import { PaidSubscription } from './entities/paid-subscription.entity';
import { Donation } from '../donations/entities/donation.entity';
import { Missionary } from '../missionaries/entities/missionary.entity';
import { CreatePaidSubscriptionDto } from './dto/create-paid-subscription.dto';
import { MissionFieldsService } from '../mission-fields/mission-fields.service';
import { MissionFieldNeedsService } from '../mission-field-needs/mission-field-needs.service';
import { VerificationStatus } from '../common/enums/verification-status.enum';
import {
  DonationStatus,
  SubscriptionStatus,
  PaymentProviderName,
} from '../common/enums/donation-status.enum';
import { PaymentProviderFactory } from '../payments/payment-provider.factory';
import { ParsedSubscriptionEvent } from '../payments/interfaces/payment-provider.interface';
import { NotificationsService } from '../notifications/notifications.service';
import { SUPER_ADMIN_ROLE_NAME } from '../roles/role.constants';
import { User } from '../users/entities/user.entity';

@Injectable()
export class PaidSubscriptionsService {
  private readonly logger = new Logger(PaidSubscriptionsService.name);

  constructor(
    @InjectRepository(PaidSubscription)
    private readonly subscriptionsRepository: Repository<PaidSubscription>,
    @InjectRepository(Donation)
    private readonly donationsRepository: Repository<Donation>,
    @InjectRepository(Missionary)
    private readonly missionariesRepository: Repository<Missionary>,
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    private readonly missionFieldsService: MissionFieldsService,
    private readonly missionFieldNeedsService: MissionFieldNeedsService,
    private readonly notificationsService: NotificationsService,
    @Inject(forwardRef(() => PaymentProviderFactory))
    private readonly paymentProviderFactory: PaymentProviderFactory,
  ) {}

  async create(dto: CreatePaidSubscriptionDto) {
    const missionField = await this.missionFieldsService.findOneAdmin(
      dto.missionFieldId,
    );
    if (missionField.verificationStatus !== VerificationStatus.VERIFIED) {
      throw new BadRequestException(
        'This mission field is not yet verified for subscriptions',
      );
    }

    if (dto.missionFieldNeedId) {
      const need = await this.missionFieldNeedsService.findOneAdmin(
        dto.missionFieldNeedId,
      );
      if (need.missionFieldId !== dto.missionFieldId) {
        throw new BadRequestException(
          'Need does not belong to the given mission field',
        );
      }
      if (need.verificationStatus !== VerificationStatus.VERIFIED) {
        throw new BadRequestException(
          'This mission field need is not yet verified for subscriptions',
        );
      }
    }

    const reference = `MIV-SUB-${randomUUID().split('-')[0].toUpperCase()}`;

    let subscription = this.subscriptionsRepository.create({
      reference,
      donorName: dto.donorName,
      donorEmail: dto.donorEmail,
      amount: dto.amount,
      currency: dto.currency.toUpperCase(),
      interval: dto.interval,
      missionFieldId: dto.missionFieldId,
      missionFieldNeedId: dto.missionFieldNeedId ?? null,
      provider: dto.provider,
      status: SubscriptionStatus.PENDING,
    });
    subscription = await this.subscriptionsRepository.save(subscription);

    const provider = this.paymentProviderFactory.getProvider(dto.provider);
    const checkout = await provider.createSubscriptionCheckout(subscription);

    subscription.providerSubscriptionId = checkout.providerSubscriptionId;
    subscription.providerCustomerId = checkout.providerCustomerId ?? null;
    await this.subscriptionsRepository.save(subscription);

    return {
      reference: subscription.reference,
      checkoutUrl: checkout.checkoutUrl,
      status: subscription.status,
    };
  }

  async findByReference(reference: string): Promise<PaidSubscription> {
    const subscription = await this.subscriptionsRepository.findOne({
      where: { reference },
      relations: { missionField: true, missionFieldNeed: true },
    });
    if (!subscription) throw new NotFoundException('Subscription not found');
    return subscription;
  }

  async cancel(reference: string): Promise<{ cancelled: true }> {
    const subscription = await this.findByReference(reference);
    const provider = this.paymentProviderFactory.getProvider(
      subscription.provider,
    );
    await provider.cancelSubscription(subscription);

    subscription.status = SubscriptionStatus.CANCELLED;
    subscription.cancelledAt = new Date();
    await this.subscriptionsRepository.save(subscription);

    return { cancelled: true };
  }

  async findAllAdmin(query: {
    page?: number;
    limit?: number;
    missionFieldId?: string;
    status?: SubscriptionStatus;
  }) {
    const { page = 1, limit = 20, missionFieldId, status } = query;
    const [data, total] = await this.subscriptionsRepository.findAndCount({
      where: {
        ...(missionFieldId ? { missionFieldId } : {}),
        ...(status ? { status } : {}),
      },
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
      relations: { missionField: true, missionFieldNeed: true },
    });
    return { data, total, page, limit };
  }

  /**
   * Apply a provider subscription webhook event to our record. Handles
   * activation, recurring renewal charges, past-due failures and cancellations.
   */
  async handleSubscriptionEvent(
    providerName: PaymentProviderName,
    event: ParsedSubscriptionEvent,
  ): Promise<void> {
    const subscription = await this.resolveSubscription(providerName, event);
    if (!subscription) {
      this.logger.warn(
        `No subscription found for ${providerName} reference ${event.providerSubscriptionId} (event ${event.eventType}); event dropped`,
      );
      return;
    }

    if (event.providerSubscriptionId) {
      subscription.providerSubscriptionId = event.providerSubscriptionId;
    }
    if (event.providerCustomerId) {
      subscription.providerCustomerId = event.providerCustomerId;
    }
    if (event.providerEmailToken) {
      subscription.providerEmailToken = event.providerEmailToken;
    }

    if (event.status === 'active') {
      subscription.status = SubscriptionStatus.ACTIVE;
      if (event.currentPeriodEnd) {
        subscription.currentPeriodEnd = event.currentPeriodEnd;
      }
      await this.subscriptionsRepository.save(subscription);

      const isCharge = this.isChargeEvent(event);
      if (isCharge) {
        const recorded = await this.recordSubscriptionDonation(
          subscription,
          event,
        );
        if (recorded) {
          await this.notifySuccessfulCharge(
            subscription,
            event.amount ?? Number(subscription.amount),
          );
        }
      }
    } else if (event.status === 'past_due') {
      subscription.status = SubscriptionStatus.PAST_DUE;
      await this.subscriptionsRepository.save(subscription);
      await this.notifyPaymentFailed(subscription, event);
    } else if (event.status === 'cancelled') {
      subscription.status = SubscriptionStatus.CANCELLED;
      subscription.cancelledAt = new Date();
      await this.subscriptionsRepository.save(subscription);
    }
  }

  private async resolveSubscription(
    providerName: PaymentProviderName,
    event: ParsedSubscriptionEvent,
  ): Promise<PaidSubscription | null> {
    let subscription = await this.subscriptionsRepository.findOne({
      where: { providerSubscriptionId: event.providerSubscriptionId },
    });

    if (!subscription && event.reference) {
      subscription = await this.subscriptionsRepository.findOne({
        where: { reference: event.reference },
      });
    }

    // Paystack subscription webhooks do not always echo our transaction
    // reference. Conservatively match a still-pending Paystack subscription by
    // donor email and amount before the provider subscription code is known.
    if (!subscription && event.customerEmail && event.amount !== undefined) {
      subscription = await this.subscriptionsRepository.findOne({
        where: {
          provider: providerName,
          donorEmail: event.customerEmail,
          status: SubscriptionStatus.PENDING,
          amount: event.amount,
        },
        order: { createdAt: 'DESC' },
      });
    }

    return subscription;
  }

  private isChargeEvent(event: ParsedSubscriptionEvent): boolean {
    return (
      event.status === 'active' &&
      Boolean(event.providerChargeId) &&
      event.amount !== undefined
    );
  }

  /**
   * Record a successful subscription charge as a donation so donation and
   * mission-field analytics include recurring giving. Idempotent by provider
   * charge id so webhook retries do not double-count.
   */
  private async recordSubscriptionDonation(
    subscription: PaidSubscription,
    event: ParsedSubscriptionEvent,
  ): Promise<boolean> {
    const chargeId = event.providerChargeId;
    const amount = event.amount;
    if (!chargeId || amount === undefined) return false;

    const donationReference = `${subscription.reference}-${chargeId}`;
    const existingByProvider = await this.donationsRepository.findOne({
      where: { provider: subscription.provider, providerReference: chargeId },
    });
    if (existingByProvider) return false;

    const existingByReference = await this.donationsRepository.findOne({
      where: { reference: donationReference },
    });
    if (existingByReference) return false;

    const donation = this.donationsRepository.create({
      reference: donationReference,
      donorName: subscription.donorName,
      donorEmail: subscription.donorEmail,
      amount,
      currency: subscription.currency,
      missionFieldId: subscription.missionFieldId,
      missionFieldNeedId: subscription.missionFieldNeedId ?? null,
      provider: subscription.provider,
      providerReference: chargeId,
      status: DonationStatus.SUCCESSFUL,
    });
    await this.donationsRepository.save(donation);

    if (subscription.missionFieldNeedId) {
      await this.missionFieldNeedsService.incrementRaised(
        subscription.missionFieldNeedId,
        amount,
      );
    }

    return true;
  }

  /** Notify the supporter, the field's assigned missionary, and admins. */
  private async notifySuccessfulCharge(
    subscription: PaidSubscription,
    amount: number,
  ): Promise<void> {
    try {
      const fieldName = await this.missionFieldName(subscription);
      const recipients = await this.chargeNotificationRecipients(subscription);

      await this.notificationsService.sendSubscriptionChargeNotification(
        recipients,
        fieldName,
        String(amount),
        subscription.currency,
        subscription.reference,
        new Date(),
      );
    } catch (error) {
      this.logger.error(
        `Failed to send charge notification for ${subscription.reference}`,
        error instanceof Error ? error.message : String(error),
      );
    }
  }

  private async notifyPaymentFailed(
    subscription: PaidSubscription,
    event: ParsedSubscriptionEvent,
  ): Promise<void> {
    try {
      const fieldName = await this.missionFieldName(subscription);
      await this.notificationsService.sendSubscriptionPaymentFailedNotice(
        subscription.donorEmail,
        subscription.donorName,
        fieldName,
        String(event.amount ?? Number(subscription.amount)),
        subscription.currency,
        subscription.reference,
      );
    } catch (error) {
      this.logger.error(
        `Failed to send payment failed notice for ${subscription.reference}`,
        error instanceof Error ? error.message : String(error),
      );
    }
  }

  private async missionFieldName(
    subscription: PaidSubscription,
  ): Promise<string> {
    try {
      const missionField = await this.missionFieldsService.findOneAdmin(
        subscription.missionFieldId,
      );
      return missionField?.name ?? 'your supported mission field';
    } catch {
      return 'your supported mission field';
    }
  }

  private async chargeNotificationRecipients(
    subscription: PaidSubscription,
  ): Promise<{ email: string; name?: string }[]> {
    const recipients: { email: string; name?: string }[] = [
      { email: subscription.donorEmail, name: subscription.donorName },
    ];

    const missionaries = await this.missionariesRepository.find({
      where: { missionFieldId: subscription.missionFieldId },
      select: { email: true, fullName: true },
    });
    for (const missionary of missionaries) {
      if (missionary.email) {
        recipients.push({ email: missionary.email, name: missionary.fullName });
      }
    }

    const admins = await this.usersRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.roles', 'role')
      .where('role.name = :name', { name: SUPER_ADMIN_ROLE_NAME })
      .getMany();
    for (const admin of admins) {
      recipients.push({ email: admin.email, name: admin.name });
    }

    return recipients;
  }
}
