import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { MissionField } from '../mission-fields/entities/mission-field.entity';
import { Missionary } from '../missionaries/entities/missionary.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { NewsletterSubscription } from './entities/newsletter-subscription.entity';
import { MissionFieldNewsletter } from './entities/mission-field-newsletter.entity';
import { MissionFieldNewslettersService } from './mission-field-newsletters.service';

describe('MissionFieldNewslettersService', () => {
  let service: MissionFieldNewslettersService;
  let newslettersRepository: { create: jest.Mock; save: jest.Mock };
  let subscriptionsRepository: { find: jest.Mock };
  let missionFieldsRepository: { findOne: jest.Mock };
  let missionariesRepository: { findOne: jest.Mock };
  let notificationsService: {
    assertEmailDeliveryConfigured: jest.Mock;
    sendMissionFieldNewsletter: jest.Mock;
  };

  beforeEach(async () => {
    newslettersRepository = {
      create: jest.fn((newsletter: Partial<MissionFieldNewsletter>) => ({
        ...newsletter,
      })),
      save: jest.fn((newsletter: Partial<MissionFieldNewsletter>) =>
        Promise.resolve({
          ...newsletter,
          id: newsletter.id ?? 'newsletter-1',
        }),
      ),
    };
    subscriptionsRepository = {
      find: jest
        .fn()
        .mockResolvedValue([
          { email: 'one@example.com' },
          { email: 'two@example.com' },
          { email: 'one@example.com' },
        ]),
    };
    missionFieldsRepository = {
      findOne: jest.fn().mockResolvedValue({
        id: 'field-1',
        name: 'Hope Community Mission',
        contactEmail: 'contact@example.org',
      }),
    };
    missionariesRepository = {
      findOne: jest.fn().mockResolvedValue({
        id: 'missionary-1',
        missionFieldId: 'field-1',
      }),
    };
    notificationsService = {
      assertEmailDeliveryConfigured: jest.fn(),
      sendMissionFieldNewsletter: jest.fn().mockResolvedValue({
        sent: 2,
        failed: 0,
      }),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        MissionFieldNewslettersService,
        {
          provide: getRepositoryToken(MissionFieldNewsletter),
          useValue: newslettersRepository,
        },
        {
          provide: getRepositoryToken(NewsletterSubscription),
          useValue: subscriptionsRepository,
        },
        {
          provide: getRepositoryToken(MissionField),
          useValue: missionFieldsRepository,
        },
        {
          provide: getRepositoryToken(Missionary),
          useValue: missionariesRepository,
        },
        {
          provide: NotificationsService,
          useValue: notificationsService,
        },
      ],
    }).compile();

    service = moduleRef.get(MissionFieldNewslettersService);
  });

  it('creates a newsletter and emails only active subscribers for its field', async () => {
    const result = await service.create(
      'missionary-1',
      {
        title: 'Field update',
        content: 'Our community outreach is growing.',
        coverImageUrl: 'https://example.com/cover.jpg',
      },
      {
        id: 'admin-1',
        email: 'admin@example.com',
        missionaryId: null,
        permissions: ['mission_field_newsletters.create'],
        roleNames: ['Super administrator'],
      },
    );

    expect(subscriptionsRepository.find).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { missionFieldId: 'field-1', isActive: true },
      }),
    );
    expect(
      notificationsService.sendMissionFieldNewsletter,
    ).toHaveBeenCalledWith(
      ['one@example.com', 'two@example.com'],
      'Hope Community Mission',
      'Field update',
      'Our community outreach is growing.',
      'contact@example.org',
      'https://example.com/cover.jpg',
    );
    expect(result).toEqual(
      expect.objectContaining({
        id: 'newsletter-1',
        missionFieldId: 'field-1',
        missionaryId: 'missionary-1',
        coverImageUrl: 'https://example.com/cover.jpg',
        recipientCount: 2,
        sentCount: 2,
        failedCount: 0,
      }),
    );
  });

  it('allows the assigned missionary to publish for their assigned field', async () => {
    await service.create(
      'missionary-1',
      { title: 'Field update', content: 'An update.' },
      {
        id: 'missionary-user-1',
        email: 'missionary@example.com',
        missionaryId: 'missionary-1',
        permissions: ['mission_field_newsletters.create'],
        roleNames: ['Missionary'],
      },
    );

    expect(missionariesRepository.findOne).toHaveBeenCalledWith({
      where: { id: 'missionary-1' },
    });
  });

  it('rejects a missionary who tries to publish for another missionary', async () => {
    missionariesRepository.findOne.mockResolvedValue({
      id: 'missionary-2',
      missionFieldId: 'field-1',
    });

    await expect(
      service.create(
        'missionary-2',
        { title: 'Field update', content: 'An update.' },
        {
          id: 'missionary-user-1',
          email: 'missionary@example.com',
          missionaryId: 'missionary-1',
          permissions: ['mission_field_newsletters.create'],
          roleNames: ['Missionary'],
        },
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);

    expect(newslettersRepository.save).not.toHaveBeenCalled();
    expect(
      notificationsService.sendMissionFieldNewsletter,
    ).not.toHaveBeenCalled();
  });

  it('rejects publishing when the missionary has no assigned field', async () => {
    missionariesRepository.findOne.mockResolvedValue({
      id: 'missionary-1',
      missionFieldId: null,
    });

    await expect(
      service.create(
        'missionary-1',
        { title: 'Field update', content: 'An update.' },
        {
          id: 'admin-1',
          email: 'admin@example.com',
          missionaryId: null,
          permissions: ['mission_field_newsletters.create'],
          roleNames: ['Super administrator'],
        },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(newslettersRepository.save).not.toHaveBeenCalled();
  });
});
