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
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { Donation } from './entities/donation.entity';
import { PaymentEvent } from './entities/payment-event.entity';
import { CreateDonationDto } from './dto/create-donation.dto';
import { ListDonationsQueryDto } from './dto/list-donations-query.dto';
import {
  DonationStatus,
  PaymentProviderName,
} from '../common/enums/donation-status.enum';
import { VerificationStatus } from '../common/enums/verification-status.enum';
import { MissionFieldsService } from '../mission-fields/mission-fields.service';
import { MissionFieldNeedsService } from '../mission-field-needs/mission-field-needs.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PaymentProviderFactory } from '../payments/payment-provider.factory';
import { ParsedWebhookEvent } from '../payments/interfaces/payment-provider.interface';
import { Between } from 'typeorm';

@Injectable()
export class DonationsService {
  private readonly logger = new Logger(DonationsService.name);

  constructor(
    @InjectRepository(Donation)
    private readonly donationsRepository: Repository<Donation>,
    @InjectRepository(PaymentEvent)
    private readonly paymentEventsRepository: Repository<PaymentEvent>,
    private readonly missionFieldsService: MissionFieldsService,
    private readonly missionFieldNeedsService: MissionFieldNeedsService,
    private readonly notificationsService: NotificationsService,
    private readonly configService: ConfigService,
    @Inject(forwardRef(() => PaymentProviderFactory))
    private readonly paymentProviderFactory: PaymentProviderFactory,
  ) {}

  async create(dto: CreateDonationDto) {
    const missionField = await this.missionFieldsService.findOneAdmin(
      dto.missionFieldId,
    );
    if (missionField.verificationStatus !== VerificationStatus.VERIFIED) {
      throw new BadRequestException(
        'This mission field is not yet verified for donations',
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
          'This mission field need is not yet verified for donations',
        );
      }
    }

    const reference = `MIV-${randomUUID().split('-')[0].toUpperCase()}`;

    let donation = this.donationsRepository.create({
      reference,
      donorName: dto.donorName,
      donorEmail: dto.donorEmail,
      amount: dto.amount,
      currency: dto.currency.toUpperCase(),
      missionFieldId: dto.missionFieldId,
      missionFieldNeedId: dto.missionFieldNeedId ?? null,
      provider: dto.provider,
      status: DonationStatus.PENDING,
    });
    donation = await this.donationsRepository.save(donation);

    const provider = this.paymentProviderFactory.getProvider(dto.provider);
    const checkout = await provider.createCheckout(donation);

    donation.providerReference = checkout.providerReference;
    await this.donationsRepository.save(donation);

    return {
      reference: donation.reference,
      checkoutUrl: checkout.checkoutUrl,
      status: donation.status,
    };
  }

  async findByReference(reference: string): Promise<Donation> {
    const donation = await this.donationsRepository.findOne({
      where: { reference },
      relations: { missionField: true, missionFieldNeed: true },
    });
    if (!donation) throw new NotFoundException('Donation not found');
    return donation;
  }

  async findAllAdmin(query: ListDonationsQueryDto) {
    const { page = 1, limit = 20, missionFieldId, status, from, to } = query;
    const [data, total] = await this.donationsRepository.findAndCount({
      where: {
        ...(missionFieldId ? { missionFieldId } : {}),
        ...(status ? { status } : {}),
        ...(from && to
          ? { createdAt: Between(new Date(from), new Date(to)) }
          : {}),
      },
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
      relations: { missionField: true, missionFieldNeed: true },
    });
    return { data, total, page, limit };
  }

  async handlePaymentEvent(
    providerName: PaymentProviderName,
    event: ParsedWebhookEvent,
  ): Promise<void> {
    const donation = await this.donationsRepository.findOne({
      where: { providerReference: event.providerReference },
    });
    if (!donation) {
      this.logger.warn(
        `No donation found for ${providerName} reference ${event.providerReference} (event ${event.eventType}); event dropped`,
      );
      return;
    }

    await this.paymentEventsRepository.save(
      this.paymentEventsRepository.create({
        donationId: donation.id,
        provider: providerName,
        eventType: event.eventType,
        amount: event.amount ?? null,
        rawPayload: event.rawPayload,
      }),
    );

    if (donation.status !== DonationStatus.PENDING) return;

    if (event.status === 'successful') {
      donation.status = DonationStatus.SUCCESSFUL;
      await this.donationsRepository.save(donation);

      if (donation.missionFieldNeedId) {
        await this.missionFieldNeedsService.incrementRaised(
          donation.missionFieldNeedId,
          donation.amount,
        );
      }

      try {
        await this.notificationsService.sendDonationReceipt(donation);
      } catch (error) {
        this.logger.error(
          `Failed to send donation receipt for ${donation.reference}`,
          error instanceof Error ? error.message : String(error),
        );
      }

      const threshold = this.configService.get<number>(
        'ADMIN_ALERT_DONATION_THRESHOLD',
      );
      if (threshold && Number(donation.amount) >= threshold) {
        try {
          await this.notificationsService.sendAdminAlert(
            'Large donation received',
            `<p>A donation of ${donation.currency} ${donation.amount} was received (reference: ${donation.reference}).</p>`,
          );
        } catch (error) {
          this.logger.error(
            `Failed to send large donation alert for ${donation.reference}`,
            error instanceof Error ? error.message : String(error),
          );
        }
      }
    } else if (event.status === 'failed') {
      donation.status = DonationStatus.FAILED;
      await this.donationsRepository.save(donation);
      try {
        await this.notificationsService.sendDonationFailedNotice(donation);
      } catch (error) {
        this.logger.error(
          `Failed to send donation failed notice for ${donation.reference}`,
          error instanceof Error ? error.message : String(error),
        );
      }
    }
  }
}
