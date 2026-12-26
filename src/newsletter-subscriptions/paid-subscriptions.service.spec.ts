import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PaidSubscriptionsService } from './paid-subscriptions.service';
import { PaidSubscription } from './entities/paid-subscription.entity';
import { Donation } from '../donations/entities/donation.entity';
import { Missionary } from '../missionaries/entities/missionary.entity';
import { User } from '../users/entities/user.entity';
import { MissionFieldsService } from '../mission-fields/mission-fields.service';
import { MissionFieldNeedsService } from '../mission-field-needs/mission-field-needs.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PaymentProviderFactory } from '../payments/payment-provider.factory';
import {
  PaymentProviderName,
  SubscriptionStatus,
} from '../common/enums/donation-status.enum';
import { SubscriptionBillingInterval } from './entities/paid-subscription.entity';

describe('PaidSubscriptionsService', () => {
  let service: PaidSubscriptionsService;
  let subscriptionsRepository: {
    findOne: jest.Mock;
    save: jest.Mock;
  };
  let donationsRepository: {
    findOne: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
  };
  let missionariesRepository: { find: jest.Mock };
  let usersRepository: { createQueryBuilder: jest.Mock };
  let missionFieldsService: { findOneAdmin: jest.Mock };
  let missionFieldNeedsService: {
    findOneAdmin: jest.Mock;
    incrementRaised: jest.Mock;
  };
  let notificationsService: {
    sendSubscriptionChargeNotification: jest.Mock;
    sendSubscriptionPaymentFailedNotice: jest.Mock;
  };
  let paymentProviderFactory: { getProvider: jest.Mock };

  const pendingSubscription = () =>
    ({
      id: 'subscription-1',
      reference: 'MIV-SUB-ABC12345',
      donorName: 'Jane Doe',
      donorEmail: 'jane@example.com',
      provider: PaymentProviderName.STRIPE,
      providerSubscriptionId: 'cs_test_123',
      providerCustomerId: 'cus_123',
      providerEmailToken: null,
      amount: 30,
      currency: 'USD',
      interval: SubscriptionBillingInterval.MONTHLY,
      missionFieldId: 'field-1',
      missionFieldNeedId: 'need-1',
      status: SubscriptionStatus.PENDING,
    }) as PaidSubscription;

  beforeEach(async () => {
    subscriptionsRepository = {
      findOne: jest.fn(),
      save: jest.fn((entity: PaidSubscription) => Promise.resolve(entity)),
    };
    donationsRepository = {
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn((dto: Record<string, unknown>) => dto),
      save: jest.fn((entity: Record<string, unknown>) =>
        Promise.resolve(entity),
      ),
    };
    missionariesRepository = { find: jest.fn().mockResolvedValue([]) };
    usersRepository = {
      createQueryBuilder: jest.fn(() => ({
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getMany: jest
          .fn()
          .mockResolvedValue([{ email: 'admin@example.com', name: 'Admin' }]),
      })),
    };
    missionFieldsService = {
      findOneAdmin: jest
        .fn()
        .mockResolvedValue({ id: 'field-1', name: 'North Field' }),
    };
    missionFieldNeedsService = {
      findOneAdmin: jest.fn(),
      incrementRaised: jest.fn().mockResolvedValue(undefined),
    };
    notificationsService = {
      sendSubscriptionChargeNotification: jest
        .fn()
        .mockResolvedValue(undefined),
      sendSubscriptionPaymentFailedNotice: jest
        .fn()
        .mockResolvedValue(undefined),
    };
    paymentProviderFactory = { getProvider: jest.fn() };

    const moduleRef = await Test.createTestingModule({
      providers: [
        PaidSubscriptionsService,
        {
          provide: getRepositoryToken(PaidSubscription),
          useValue: subscriptionsRepository,
        },
        {
          provide: getRepositoryToken(Donation),
          useValue: donationsRepository,
        },
        {
          provide: getRepositoryToken(Missionary),
          useValue: missionariesRepository,
        },
        { provide: getRepositoryToken(User), useValue: usersRepository },
        { provide: MissionFieldsService, useValue: missionFieldsService },
        {
          provide: MissionFieldNeedsService,
          useValue: missionFieldNeedsService,
        },
        { provide: NotificationsService, useValue: notificationsService },
        { provide: PaymentProviderFactory, useValue: paymentProviderFactory },
      ],
    }).compile();

    service = moduleRef.get(PaidSubscriptionsService);
  });

  it('activates a subscription, stores provider ids, and records the charge once', async () => {
    const subscription = pendingSubscription();
    subscriptionsRepository.findOne.mockResolvedValue(subscription);

    await service.handleSubscriptionEvent(PaymentProviderName.STRIPE, {
      providerSubscriptionId: 'sub_123',
      eventType: 'invoice.payment_succeeded',
      status: 'active',
      amount: 30,
      currentPeriodEnd: new Date('2026-02-01T00:00:00.000Z'),
      providerChargeId: 'in_123',
      providerCustomerId: 'cus_123',
      rawPayload: {},
    });

    expect(subscription.status).toBe(SubscriptionStatus.ACTIVE);
    expect(subscription.providerSubscriptionId).toBe('sub_123');
    expect(subscription.currentPeriodEnd).toEqual(
      new Date('2026-02-01T00:00:00.000Z'),
    );
    expect(donationsRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        reference: 'MIV-SUB-ABC12345-in_123',
        providerReference: 'in_123',
        missionFieldNeedId: 'need-1',
      }),
    );
    expect(missionFieldNeedsService.incrementRaised).toHaveBeenCalledWith(
      'need-1',
      30,
    );
    expect(
      notificationsService.sendSubscriptionChargeNotification,
    ).toHaveBeenCalled();
  });

  it('does not duplicate donation or notification for an already-recorded charge', async () => {
    const subscription = pendingSubscription();
    subscription.status = SubscriptionStatus.ACTIVE;
    subscriptionsRepository.findOne.mockResolvedValue(subscription);
    donationsRepository.findOne.mockResolvedValue({ id: 'existing-donation' });

    await service.handleSubscriptionEvent(PaymentProviderName.STRIPE, {
      providerSubscriptionId: 'sub_123',
      eventType: 'invoice.payment_succeeded',
      status: 'active',
      amount: 30,
      providerChargeId: 'in_123',
      rawPayload: {},
    });

    expect(donationsRepository.create).not.toHaveBeenCalled();
    expect(missionFieldNeedsService.incrementRaised).not.toHaveBeenCalled();
    expect(
      notificationsService.sendSubscriptionChargeNotification,
    ).not.toHaveBeenCalled();
  });

  it('marks past-due subscriptions and notifies the supporter', async () => {
    const subscription = pendingSubscription();
    subscription.status = SubscriptionStatus.ACTIVE;
    subscriptionsRepository.findOne.mockResolvedValue(subscription);

    await service.handleSubscriptionEvent(PaymentProviderName.PAYSTACK, {
      providerSubscriptionId: 'SUB_123',
      eventType: 'invoice.payment_failed',
      status: 'past_due',
      amount: 30,
      rawPayload: {},
    });

    expect(subscription.status).toBe(SubscriptionStatus.PAST_DUE);
    expect(
      notificationsService.sendSubscriptionPaymentFailedNotice,
    ).toHaveBeenCalledWith(
      'jane@example.com',
      'Jane Doe',
      'North Field',
      '30',
      'USD',
      'MIV-SUB-ABC12345',
    );
  });
});
