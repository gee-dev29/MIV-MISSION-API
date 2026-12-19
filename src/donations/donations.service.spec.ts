import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException } from '@nestjs/common';
import { DonationsService } from './donations.service';
import { Donation } from './entities/donation.entity';
import { PaymentEvent } from './entities/payment-event.entity';
import { MissionFieldsService } from '../mission-fields/mission-fields.service';
import { MissionFieldNeedsService } from '../mission-field-needs/mission-field-needs.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PaymentProviderFactory } from '../payments/payment-provider.factory';
import { VerificationStatus } from '../common/enums/verification-status.enum';
import {
  DonationStatus,
  PaymentProviderName,
} from '../common/enums/donation-status.enum';
import { ConfigService } from '@nestjs/config';

describe('DonationsService', () => {
  let service: DonationsService;
  let missionFieldsService: { findOneAdmin: jest.Mock };
  let missionFieldNeedsService: {
    findOneAdmin: jest.Mock;
    incrementRaised: jest.Mock;
  };
  let donationsRepository: {
    create: jest.Mock;
    save: jest.Mock;
    findOne: jest.Mock;
  };
  let paymentEventsRepository: { create: jest.Mock; save: jest.Mock };
  let notificationsService: {
    sendDonationReceipt: jest.Mock;
    sendDonationFailedNotice: jest.Mock;
    sendAdminAlert: jest.Mock;
  };
  let paymentProviderFactory: { getProvider: jest.Mock };

  beforeEach(async () => {
    missionFieldsService = { findOneAdmin: jest.fn() };
    missionFieldNeedsService = {
      findOneAdmin: jest.fn(),
      incrementRaised: jest.fn(),
    };
    donationsRepository = {
      create: jest.fn((dto: Partial<Donation>) => dto),
      save: jest.fn((entity: Partial<Donation>) => ({
        id: 'donation-1',
        ...entity,
      })),
      findOne: jest.fn(),
    };
    paymentEventsRepository = {
      create: jest.fn((dto: Record<string, unknown>) => dto),
      save: jest.fn((entity: Record<string, unknown>) => entity),
    };
    notificationsService = {
      sendDonationReceipt: jest.fn(),
      sendDonationFailedNotice: jest.fn(),
      sendAdminAlert: jest.fn(),
    };
    paymentProviderFactory = { getProvider: jest.fn() };

    const moduleRef = await Test.createTestingModule({
      providers: [
        DonationsService,
        {
          provide: getRepositoryToken(Donation),
          useValue: donationsRepository,
        },
        {
          provide: getRepositoryToken(PaymentEvent),
          useValue: paymentEventsRepository,
        },
        { provide: MissionFieldsService, useValue: missionFieldsService },
        {
          provide: MissionFieldNeedsService,
          useValue: missionFieldNeedsService,
        },
        {
          provide: NotificationsService,
          useValue: notificationsService,
        },
        { provide: ConfigService, useValue: { get: jest.fn() } },
        { provide: PaymentProviderFactory, useValue: paymentProviderFactory },
      ],
    }).compile();

    service = moduleRef.get(DonationsService);
  });

  it('rejects a donation to a mission field that is not verified', async () => {
    missionFieldsService.findOneAdmin.mockResolvedValue({
      id: 'field-1',
      verificationStatus: VerificationStatus.PENDING,
    });

    await expect(
      service.create({
        donorName: 'Jane Doe',
        donorEmail: 'jane@example.com',
        amount: 50,
        currency: 'USD',
        missionFieldId: 'field-1',
        provider: PaymentProviderName.STRIPE,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a donation to a need that is not verified, even if the field is verified', async () => {
    missionFieldsService.findOneAdmin.mockResolvedValue({
      id: 'field-1',
      verificationStatus: VerificationStatus.VERIFIED,
    });
    missionFieldNeedsService.findOneAdmin.mockResolvedValue({
      id: 'need-1',
      missionFieldId: 'field-1',
      verificationStatus: VerificationStatus.PENDING,
    });

    await expect(
      service.create({
        donorName: 'Jane Doe',
        donorEmail: 'jane@example.com',
        amount: 50,
        currency: 'USD',
        missionFieldId: 'field-1',
        missionFieldNeedId: 'need-1',
        provider: PaymentProviderName.STRIPE,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('creates a pending donation and starts checkout when field and need are verified', async () => {
    missionFieldsService.findOneAdmin.mockResolvedValue({
      id: 'field-1',
      verificationStatus: VerificationStatus.VERIFIED,
    });
    missionFieldNeedsService.findOneAdmin.mockResolvedValue({
      id: 'need-1',
      missionFieldId: 'field-1',
      verificationStatus: VerificationStatus.VERIFIED,
    });
    paymentProviderFactory.getProvider.mockReturnValue({
      createCheckout: jest.fn().mockResolvedValue({
        checkoutUrl: 'https://example.com/checkout',
        providerReference: 'ref-123',
      }),
    });

    const result = await service.create({
      donorName: 'Jane Doe',
      donorEmail: 'jane@example.com',
      amount: 50,
      currency: 'usd',
      missionFieldId: 'field-1',
      missionFieldNeedId: 'need-1',
      provider: PaymentProviderName.STRIPE,
    });

    expect(result.checkoutUrl).toBe('https://example.com/checkout');
    expect(result.status).toBe('pending');
    expect(donationsRepository.save).toHaveBeenCalled();
  });

  describe('handlePaymentEvent', () => {
    const pendingDonation = () => ({
      id: 'donation-1',
      reference: 'MIV-ABC123',
      donorName: 'Jane Doe',
      donorEmail: 'jane@example.com',
      amount: 50,
      currency: 'USD',
      missionFieldId: 'field-1',
      missionFieldNeedId: null,
      provider: PaymentProviderName.STRIPE,
      providerReference: 'cs_test_123',
      status: DonationStatus.PENDING,
    });

    const successfulEvent = {
      providerReference: 'cs_test_123',
      eventType: 'checkout.session.completed',
      status: 'successful' as const,
      amount: 50,
      rawPayload: { id: 'evt_1' },
    };

    it('marks the donation successful and stores the payment event', async () => {
      const donation = pendingDonation();
      donationsRepository.findOne.mockResolvedValue(donation);

      await service.handlePaymentEvent(
        PaymentProviderName.STRIPE,
        successfulEvent,
      );

      expect(donation.status).toBe(DonationStatus.SUCCESSFUL);
      expect(paymentEventsRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ amount: 50 }),
      );
      expect(notificationsService.sendDonationReceipt).toHaveBeenCalledWith(
        donation,
      );
    });

    it('stores a null event amount when the provider sends none', async () => {
      const donation = pendingDonation();
      donationsRepository.findOne.mockResolvedValue(donation);

      await service.handlePaymentEvent(PaymentProviderName.STRIPE, {
        ...successfulEvent,
        amount: undefined,
      });

      expect(paymentEventsRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ amount: null }),
      );
    });

    it('still records the success when the receipt email fails', async () => {
      const donation = pendingDonation();
      donationsRepository.findOne.mockResolvedValue(donation);
      notificationsService.sendDonationReceipt.mockRejectedValue(
        new Error('SMTP down'),
      );

      await expect(
        service.handlePaymentEvent(PaymentProviderName.STRIPE, successfulEvent),
      ).resolves.toBeUndefined();

      expect(donation.status).toBe(DonationStatus.SUCCESSFUL);
      expect(donationsRepository.save).toHaveBeenCalledWith(donation);
      expect(paymentEventsRepository.save).toHaveBeenCalled();
    });

    it('drops the event when no donation has the provider reference yet', async () => {
      donationsRepository.findOne.mockResolvedValue(null);

      await expect(
        service.handlePaymentEvent(PaymentProviderName.STRIPE, successfulEvent),
      ).resolves.toBeUndefined();

      expect(paymentEventsRepository.save).not.toHaveBeenCalled();
      expect(donationsRepository.save).not.toHaveBeenCalled();
    });
  });
});
