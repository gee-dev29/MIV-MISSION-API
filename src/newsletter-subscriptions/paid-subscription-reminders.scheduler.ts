import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PaidSubscriptionRemindersService } from './paid-subscription-reminders.service';

/**
 * Daily sweep that emails supporters when their recurring subscription is
 * one week away, two days away, and due today.
 */
@Injectable()
export class PaidSubscriptionRemindersScheduler {
  private readonly logger = new Logger(PaidSubscriptionRemindersScheduler.name);

  constructor(
    private readonly remindersService: PaidSubscriptionRemindersService,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_8AM, {
    name: 'subscription-renewal-reminders',
  })
  async handleDailyReminders(): Promise<void> {
    try {
      const result = await this.remindersService.sendDueReminders();
      this.logger.log(
        `Subscription renewal sweep: checked ${result.checked}, sent ${result.remindersSent}`,
      );
    } catch (error) {
      this.logger.error(
        'Subscription renewal reminder sweep failed',
        error instanceof Error ? error.message : String(error),
      );
    }
  }
}
