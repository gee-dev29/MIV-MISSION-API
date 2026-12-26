import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MissionField } from '../mission-fields/entities/mission-field.entity';
import { NewsletterSubscription } from './entities/newsletter-subscription.entity';
import { NewsletterSubscriptionsController } from './newsletter-subscriptions.controller';
import { NewsletterSubscriptionsService } from './newsletter-subscriptions.service';
import { MissionFieldNewsletter } from './entities/mission-field-newsletter.entity';
import { MissionFieldNewslettersController } from './mission-field-newsletters.controller';
import { MissionFieldNewslettersService } from './mission-field-newsletters.service';
import { PaidSubscription } from './entities/paid-subscription.entity';
import { PaidSubscriptionsController } from './paid-subscriptions.controller';
import { PaidSubscriptionsService } from './paid-subscriptions.service';
import { PaidSubscriptionRemindersService } from './paid-subscription-reminders.service';
import { PaidSubscriptionRemindersScheduler } from './paid-subscription-reminders.scheduler';
import { Donation } from '../donations/entities/donation.entity';
import { User } from '../users/entities/user.entity';
import { Missionary } from '../missionaries/entities/missionary.entity';
import { NotificationsModule } from '../notifications/notifications.module';
import { MissionFieldsModule } from '../mission-fields/mission-fields.module';
import { MissionFieldNeedsModule } from '../mission-field-needs/mission-field-needs.module';
import { PaymentsModule } from '../payments/payments.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      NewsletterSubscription,
      MissionField,
      MissionFieldNewsletter,
      Missionary,
      PaidSubscription,
      Donation,
      User,
    ]),
    NotificationsModule,
    MissionFieldsModule,
    MissionFieldNeedsModule,
    forwardRef(() => PaymentsModule),
  ],
  providers: [
    NewsletterSubscriptionsService,
    MissionFieldNewslettersService,
    PaidSubscriptionsService,
    PaidSubscriptionRemindersService,
    PaidSubscriptionRemindersScheduler,
  ],
  controllers: [
    NewsletterSubscriptionsController,
    MissionFieldNewslettersController,
    PaidSubscriptionsController,
  ],
  exports: [PaidSubscriptionsService, PaidSubscriptionRemindersService],
})
export class NewsletterSubscriptionsModule {}
