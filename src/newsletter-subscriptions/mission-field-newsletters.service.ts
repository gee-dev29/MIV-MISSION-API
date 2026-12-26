import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  MISSIONARY_ROLE_NAME,
  SUPER_ADMIN_ROLE_NAME,
} from '../roles/role.constants';
import { AuthenticatedUser } from '../users/users.service';
import { MissionField } from '../mission-fields/entities/mission-field.entity';
import { Missionary } from '../missionaries/entities/missionary.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { NewsletterSubscription } from './entities/newsletter-subscription.entity';
import { MissionFieldNewsletter } from './entities/mission-field-newsletter.entity';
import { CreateMissionFieldNewsletterDto } from './dto/create-mission-field-newsletter.dto';

@Injectable()
export class MissionFieldNewslettersService {
  constructor(
    @InjectRepository(MissionFieldNewsletter)
    private readonly newslettersRepository: Repository<MissionFieldNewsletter>,
    @InjectRepository(NewsletterSubscription)
    private readonly subscriptionsRepository: Repository<NewsletterSubscription>,
    @InjectRepository(MissionField)
    private readonly missionFieldsRepository: Repository<MissionField>,
    @InjectRepository(Missionary)
    private readonly missionariesRepository: Repository<Missionary>,
    private readonly notificationsService: NotificationsService,
  ) {}

  async create(
    missionaryId: string,
    dto: CreateMissionFieldNewsletterDto,
    user: AuthenticatedUser,
  ) {
    const missionary = await this.missionariesRepository.findOne({
      where: { id: missionaryId },
    });
    if (!missionary) throw new NotFoundException('Missionary not found');
    if (!missionary.missionFieldId) {
      throw new BadRequestException(
        'The missionary must be assigned to a mission field before publishing a newsletter',
      );
    }

    const isSuperAdmin = user.roleNames.includes(SUPER_ADMIN_ROLE_NAME);
    const isAssignedMissionary =
      user.roleNames.includes(MISSIONARY_ROLE_NAME) &&
      user.missionaryId === missionary.id;
    if (!isSuperAdmin && !isAssignedMissionary) {
      throw new ForbiddenException(
        'Only a super administrator or the missionary can publish a newsletter for that missionary',
      );
    }

    const missionFieldId = missionary.missionFieldId;
    const missionField = await this.missionFieldsRepository.findOne({
      where: { id: missionFieldId },
    });
    if (!missionField) throw new NotFoundException('Mission field not found');

    const title = dto.title.trim();
    const content = dto.content.trim();
    if (!title || !content) {
      throw new BadRequestException(
        'Newsletter title and content cannot be empty',
      );
    }
    const coverImageUrl = dto.coverImageUrl?.trim() || null;

    const subscriptions = await this.subscriptionsRepository.find({
      where: { missionFieldId, isActive: true },
      select: { email: true },
      order: { createdAt: 'ASC' },
    });
    const recipients = [...new Set(subscriptions.map(({ email }) => email))];
    if (recipients.length) {
      this.notificationsService.assertEmailDeliveryConfigured();
    }

    const newsletter = await this.newslettersRepository.save(
      this.newslettersRepository.create({
        missionFieldId,
        missionaryId: missionary.id,
        createdByUserId: user.id,
        title,
        content,
        coverImageUrl,
        recipientCount: recipients.length,
        sentCount: 0,
        failedCount: 0,
        sentAt: null,
      }),
    );

    const delivery = await this.notificationsService.sendMissionFieldNewsletter(
      recipients,
      missionField.name,
      title,
      content,
      missionField.contactEmail,
      coverImageUrl,
    );

    newsletter.sentCount = delivery.sent;
    newsletter.failedCount = delivery.failed;
    newsletter.sentAt = new Date();
    await this.newslettersRepository.save(newsletter);

    return {
      id: newsletter.id,
      missionFieldId,
      missionaryId: missionary.id,
      title: newsletter.title,
      coverImageUrl: newsletter.coverImageUrl,
      recipientCount: newsletter.recipientCount,
      sentCount: newsletter.sentCount,
      failedCount: newsletter.failedCount,
      sentAt: newsletter.sentAt,
    };
  }
}
