import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { Donation } from '../donations/entities/donation.entity';
import { MissionField } from '../mission-fields/entities/mission-field.entity';
import { MissionFieldNeed } from '../mission-field-needs/entities/mission-field-need.entity';
import { PaidSubscription } from '../newsletter-subscriptions/entities/paid-subscription.entity';
import { SubscriptionStatus } from '../common/enums/donation-status.enum';
import { SubscriptionBillingInterval } from '../newsletter-subscriptions/entities/paid-subscription.entity';
import { MissionFieldNeedStatus } from '../mission-field-needs/entities/mission-field-need.entity';
import { VerificationStatus } from '../common/enums/verification-status.enum';

describe('ReportsService', () => {
  let service: ReportsService;
  let donationsRepository: { find: jest.Mock };
  let missionFieldsRepository: { findOne: jest.Mock };
  let needsRepository: { findOne: jest.Mock };
  let subscriptionsRepository: { find: jest.Mock };

  const need = {
    id: 'need-1',
    missionFieldId: 'field-1',
    description: 'Clean water',
    type: 'water',
    targetAmount: 1000,
    amountRaised: 120,
    status: MissionFieldNeedStatus.OPEN,
    verificationStatus: VerificationStatus.VERIFIED,
  } as MissionFieldNeed;

  const subscription = {
    id: 'sub-1',
    reference: 'MIV-SUB-ABC12345',
    missionFieldId: 'field-1',
    missionFieldNeedId: 'need-1',
    amount: 30,
    currency: 'USD',
    interval: SubscriptionBillingInterval.MONTHLY,
    status: SubscriptionStatus.ACTIVE,
    missionField: { id: 'field-1', name: 'North Field' },
    missionFieldNeed: need,
  } as PaidSubscription;

  beforeEach(async () => {
    donationsRepository = { find: jest.fn().mockResolvedValue([]) };
    missionFieldsRepository = { findOne: jest.fn() };
    needsRepository = { findOne: jest.fn() };
    subscriptionsRepository = { find: jest.fn().mockResolvedValue([]) };

    const moduleRef = await Test.createTestingModule({
      providers: [
        ReportsService,
        {
          provide: getRepositoryToken(Donation),
          useValue: donationsRepository,
        },
        {
          provide: getRepositoryToken(MissionField),
          useValue: missionFieldsRepository,
        },
        {
          provide: getRepositoryToken(MissionFieldNeed),
          useValue: needsRepository,
        },
        {
          provide: getRepositoryToken(PaidSubscription),
          useValue: subscriptionsRepository,
        },
      ],
    }).compile();

    service = moduleRef.get(ReportsService);
  });

  it('includes per-need subscription metrics in mission field summaries', async () => {
    missionFieldsRepository.findOne.mockResolvedValue({
      id: 'field-1',
      name: 'North Field',
      needs: [need],
    });
    subscriptionsRepository.find.mockResolvedValue([subscription]);

    const result = await service.missionFieldSummary('field-1');

    expect(result.needs[0]).toMatchObject({
      id: 'need-1',
      donationCount: 0,
      subscriptions: {
        total: 1,
        activeCount: 1,
        pastDueCount: 0,
        monthlyRecurringAmount: 30,
      },
    });
    expect(result.subscriptions.monthlyRecurringAmount).toBe(30);
  });

  it('validates that a need belongs to the mission field', async () => {
    needsRepository.findOne.mockResolvedValue({
      ...need,
      missionFieldId: 'other-field',
    });

    await expect(
      service.missionFieldNeedAnalytics('field-1', 'need-1'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('returns donation series and subscription metrics for a need', async () => {
    needsRepository.findOne.mockResolvedValue(need);
    donationsRepository.find.mockResolvedValue([
      {
        id: 'donation-1',
        amount: 50,
        createdAt: new Date('2026-01-15T00:00:00.000Z'),
      },
    ]);
    subscriptionsRepository.find.mockResolvedValue([subscription]);

    const result = await service.missionFieldNeedAnalytics('field-1', 'need-1');

    expect(result.totalRaised).toBe(50);
    expect(result.series).toEqual([{ month: '2026-01', total: 50 }]);
    expect(result.subscriptions.activeCount).toBe(1);
    expect(result.subscriptions.monthlyRecurringAmount).toBe(30);
  });
});
