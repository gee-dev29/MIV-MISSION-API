import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaidSubscription } from './entities/paid-subscription.entity';
import { SubscriptionStatus } from '../common/enums/donation-status.enum';
import { NotificationsService } from '../notifications/notifications.service';

/**
 * Offsets (in whole days) before the next renewal at which a supporter is
 * reminded: one week out, two days out, and on the day the renewal is due.
 */
export const RENEWAL_REMINDER_OFFSETS_DAYS = [7, 2, 0] as const;

@Injectable()
export class PaidSubscriptionRemindersService {
  private readonly logger = new Logger(PaidSubscriptionRemindersService.name);

  constructor(
    @InjectRepository(PaidSubscription)
    private readonly subscriptionsRepository: Repository<PaidSubscription>,
    private readonly notificationsService: NotificationsService,
  ) {}

  /**
   * Runs the reminder sweep for all active subscriptions whose next renewal
   * is due in 7 days, 2 days, or today. Safe to call repeatedly: each reminder
   * window is recorded on the subscription so a supporter is never notified
   * twice for the same cycle.
   */
  async sendDueReminders(now: Date = new Date()): Promise<{
    checked: number;
    remindersSent: number;
  }> {
    const subscriptions = await this.subscriptionsRepository.find({
      where: { status: SubscriptionStatus.ACTIVE },
      relations: { missionField: true },
    });

    let remindersSent = 0;

    for (const subscription of subscriptions) {
      if (!subscription.currentPeriodEnd) continue;

      const daysUntilRenewal = this.daysUntil(
        subscription.currentPeriodEnd,
        now,
      );
      if (
        !(RENEWAL_REMINDER_OFFSETS_DAYS as readonly number[]).includes(
          daysUntilRenewal,
        )
      ) {
        continue;
      }

      const cycleKey = subscription.currentPeriodEnd.toISOString().slice(0, 10);
      const reminderKey = `${cycleKey}:${daysUntilRenewal}`;
      if (subscription.reminderSent?.[reminderKey]) continue;

      try {
        await this.notificationsService.sendSubscriptionRenewalReminder(
          subscription.donorEmail,
          subscription.donorName,
          subscription.missionField?.name ?? 'your supported mission field',
          String(subscription.amount),
          subscription.currency,
          subscription.currentPeriodEnd,
          daysUntilRenewal,
        );

        subscription.reminderSent = {
          ...(subscription.reminderSent ?? {}),
          [reminderKey]: true,
        };
        await this.subscriptionsRepository.save(subscription);
        remindersSent += 1;
      } catch (error) {
        this.logger.error(
          `Failed to send renewal reminder for subscription ${subscription.reference}`,
          error instanceof Error ? error.message : String(error),
        );
      }
    }

    return { checked: subscriptions.length, remindersSent };
  }

  private daysUntil(target: Date, now: Date): number {
    const startOfDay = (d: Date) =>
      Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    return Math.round((startOfDay(target) - startOfDay(now)) / 86_400_000);
  }
}
