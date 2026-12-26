import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { MissionField } from '../mission-fields/entities/mission-field.entity';
import { NewsletterSubscription } from './entities/newsletter-subscription.entity';
import { NewsletterSubscriptionsService } from './newsletter-subscriptions.service';

describe('NewsletterSubscriptionsService', () => {
  let service: NewsletterSubscriptionsService;
  let subscriptionsRepository: {
    upsert: jest.Mock<
      Promise<unknown>,
      [Partial<NewsletterSubscription>, string[]]
    >;
    findOneBy: jest.Mock<
      Promise<NewsletterSubscription | null>,
      [Partial<NewsletterSubscription>]
    >;
    save: jest.Mock<Promise<NewsletterSubscription>, [NewsletterSubscription]>;
    findAndCount: jest.Mock<
      Promise<[NewsletterSubscription[], number]>,
      [unknown]
    >;
  };
  let missionFieldsRepository: { findOne: jest.Mock };

  beforeEach(async () => {
    subscriptionsRepository = {
      upsert: jest.fn<
        Promise<unknown>,
        [Partial<NewsletterSubscription>, string[]]
      >(),
      findOneBy: jest.fn<
        Promise<NewsletterSubscription | null>,
        [Partial<NewsletterSubscription>]
      >(),
      save: jest.fn<Promise<NewsletterSubscription>, [NewsletterSubscription]>(
        (subscription) => Promise.resolve(subscription),
      ),
      findAndCount: jest.fn<
        Promise<[NewsletterSubscription[], number]>,
        [unknown]
      >(),
    };
    missionFieldsRepository = {
      findOne: jest.fn().mockResolvedValue({ id: 'field-1' }),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        NewsletterSubscriptionsService,
        {
          provide: getRepositoryToken(NewsletterSubscription),
          useValue: subscriptionsRepository,
        },
        {
          provide: getRepositoryToken(MissionField),
          useValue: missionFieldsRepository,
        },
      ],
    }).compile();

    service = moduleRef.get(NewsletterSubscriptionsService);
  });

  it('creates an account-free subscription with explicit opt-in and returns its unsubscribe ID', async () => {
    subscriptionsRepository.findOneBy.mockResolvedValue({
      id: 'subscription-1',
    } as NewsletterSubscription);
    const result = await service.subscribe({
      email: '  Jane.Doe@Example.com ',
      missionFieldId: 'field-1',
      consent: true,
    });

    const subscription = subscriptionsRepository.upsert.mock.calls[0]?.[0];
    expect(subscription).toEqual(
      expect.objectContaining({
        email: 'jane.doe@example.com',
        missionFieldId: 'field-1',
        isActive: true,
        unsubscribedAt: null,
      }),
    );
    expect(result).toEqual(
      expect.objectContaining({
        subscriptionId: 'subscription-1',
        email: 'jane.doe@example.com',
        missionFieldId: 'field-1',
        subscribed: true,
      }),
    );
  });

  it('only allows subscriptions to verified mission fields', async () => {
    missionFieldsRepository.findOne.mockResolvedValue(null);

    await expect(
      service.subscribe({
        email: 'jane@example.com',
        missionFieldId: 'field-1',
        consent: true,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(subscriptionsRepository.upsert).not.toHaveBeenCalled();
  });

  it('deactivates a subscription using its unsubscribe token', async () => {
    const subscriptionId = '123e4567-e89b-12d3-a456-426614174000';
    const subscription: NewsletterSubscription = {
      id: subscriptionId,
      email: 'jane@example.com',
      missionField: new MissionField(),
      missionFieldId: 'field-1',
      isActive: true,
      unsubscribedAt: null,
      consentedAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    subscriptionsRepository.findOneBy.mockResolvedValue(subscription);

    await expect(service.unsubscribe(subscriptionId)).resolves.toEqual({
      unsubscribed: true,
    });

    expect(subscriptionsRepository.findOneBy).toHaveBeenCalledWith({
      id: subscriptionId,
    });
    const savedSubscription = subscriptionsRepository.save.mock.calls[0]?.[0];
    expect(savedSubscription?.isActive).toBe(false);
    expect(savedSubscription?.unsubscribedAt).toBeInstanceOf(Date);
  });
});
