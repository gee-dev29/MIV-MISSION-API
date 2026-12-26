import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MissionField } from '../mission-fields/entities/mission-field.entity';
import { VerificationStatus } from '../common/enums/verification-status.enum';
import { CreateNewsletterSubscriptionDto } from './dto/create-newsletter-subscription.dto';
import { ListNewsletterSubscriptionsQueryDto } from './dto/list-newsletter-subscriptions-query.dto';
import { NewsletterSubscription } from './entities/newsletter-subscription.entity';

@Injectable()
export class NewsletterSubscriptionsService {
  constructor(
    @InjectRepository(NewsletterSubscription)
    private readonly subscriptionsRepository: Repository<NewsletterSubscription>,
    @InjectRepository(MissionField)
    private readonly missionFieldsRepository: Repository<MissionField>,
  ) {}

  async subscribe(dto: CreateNewsletterSubscriptionDto) {
    const missionField = await this.missionFieldsRepository.findOne({
      where: {
        id: dto.missionFieldId,
        verificationStatus: VerificationStatus.VERIFIED,
      },
      select: { id: true },
    });
    if (!missionField) throw new NotFoundException('Mission field not found');

    const email = dto.email.trim().toLowerCase();
    await this.subscriptionsRepository.upsert(
      {
        email,
        missionFieldId: dto.missionFieldId,
        isActive: true,
        consentedAt: new Date(),
        unsubscribedAt: null,
      },
      ['email', 'missionFieldId'],
    );
    const subscription = await this.subscriptionsRepository.findOneBy({
      email,
      missionFieldId: dto.missionFieldId,
    });
    if (!subscription) {
      throw new InternalServerErrorException(
        'Newsletter subscription was not persisted',
      );
    }

    return {
      subscriptionId: subscription.id,
      email,
      missionFieldId: dto.missionFieldId,
      subscribed: true,
    };
  }

  async unsubscribe(subscriptionId: string) {
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        subscriptionId,
      )
    ) {
      throw new NotFoundException('Subscription not found');
    }

    const subscription = await this.subscriptionsRepository.findOneBy({
      id: subscriptionId,
    });
    if (!subscription) {
      throw new NotFoundException('Subscription not found');
    }

    if (subscription.isActive) {
      subscription.isActive = false;
      subscription.unsubscribedAt = new Date();
      await this.subscriptionsRepository.save(subscription);
    }

    return { unsubscribed: true };
  }

  async findActiveForMissionField(
    missionFieldId: string,
    query: ListNewsletterSubscriptionsQueryDto,
  ) {
    const { page = 1, limit = 20 } = query;
    const [subscriptions, total] =
      await this.subscriptionsRepository.findAndCount({
        where: { missionFieldId, isActive: true },
        select: {
          id: true,
          email: true,
          consentedAt: true,
          createdAt: true,
        },
        skip: (page - 1) * limit,
        take: limit,
        order: { createdAt: 'DESC' },
      });

    return { data: subscriptions, total, page, limit };
  }
}
