import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { Donation } from '../donations/entities/donation.entity';
import { MissionField } from '../mission-fields/entities/mission-field.entity';
import { MissionFieldNeed } from '../mission-field-needs/entities/mission-field-need.entity';
import {
  DonationStatus,
  SubscriptionStatus,
} from '../common/enums/donation-status.enum';
import { PaidSubscription } from '../newsletter-subscriptions/entities/paid-subscription.entity';
import { SubscriptionBillingInterval } from '../newsletter-subscriptions/entities/paid-subscription.entity';

type SubscriptionStatusCounts = Record<SubscriptionStatus, number>;

export interface SubscriptionBreakdown {
  total: number;
  byStatus: SubscriptionStatusCounts;
  activeCount: number;
  pastDueCount: number;
  monthlyRecurringAmount: number;
}

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Donation)
    private readonly donationsRepository: Repository<Donation>,
    @InjectRepository(MissionField)
    private readonly missionFieldsRepository: Repository<MissionField>,
    @InjectRepository(MissionFieldNeed)
    private readonly needsRepository: Repository<MissionFieldNeed>,
    @InjectRepository(PaidSubscription)
    private readonly subscriptionsRepository: Repository<PaidSubscription>,
  ) {}

  async overview(from?: string, to?: string) {
    const where = {
      status: DonationStatus.SUCCESSFUL,
      ...(from && to
        ? { createdAt: Between(new Date(from), new Date(to)) }
        : {}),
    };

    const donations = await this.donationsRepository.find({
      where,
      relations: { missionField: true, missionFieldNeed: true },
    });

    const totalRaised = donations.reduce((sum, d) => sum + Number(d.amount), 0);

    const byMissionField = new Map<
      string,
      { missionFieldId: string; name: string; total: number }
    >();
    const byCountry = new Map<string, number>();
    const byMissionFieldNeed = new Map<
      string,
      { missionFieldNeedId: string; description: string; total: number }
    >();

    for (const donation of donations) {
      const missionField = donation.missionField;
      if (missionField) {
        const entry = byMissionField.get(missionField.id) ?? {
          missionFieldId: missionField.id,
          name: missionField.name,
          total: 0,
        };
        entry.total += Number(donation.amount);
        byMissionField.set(missionField.id, entry);

        byCountry.set(
          missionField.country,
          (byCountry.get(missionField.country) ?? 0) + Number(donation.amount),
        );
      }

      if (donation.missionFieldNeed) {
        const entry = byMissionFieldNeed.get(donation.missionFieldNeed.id) ?? {
          missionFieldNeedId: donation.missionFieldNeed.id,
          description: donation.missionFieldNeed.description,
          total: 0,
        };
        entry.total += Number(donation.amount);
        byMissionFieldNeed.set(donation.missionFieldNeed.id, entry);
      }
    }

    const subscriptions = await this.subscriptionsRepository.find({
      relations: { missionField: true, missionFieldNeed: true },
    });
    const activeSubscriptions = subscriptions.filter(
      (subscription) => subscription.status === SubscriptionStatus.ACTIVE,
    );

    return {
      totalRaised,
      donationCount: donations.length,
      topMissionFields: [...byMissionField.values()]
        .sort((a, b) => b.total - a.total)
        .slice(0, 10),
      byCountry: Object.fromEntries(byCountry),
      topMissionFieldNeeds: [...byMissionFieldNeed.values()]
        .sort((a, b) => b.total - a.total)
        .slice(0, 10),
      subscriptions: {
        ...this.subscriptionBreakdown(subscriptions),
        byMissionField:
          this.subscriptionBreakdownByMissionField(activeSubscriptions),
        byMissionFieldNeed:
          this.subscriptionBreakdownByNeed(activeSubscriptions),
      },
    };
  }

  async missionFieldSummary(missionFieldId: string) {
    const missionField = await this.missionFieldsRepository.findOne({
      where: { id: missionFieldId },
      relations: { needs: true },
    });
    if (!missionField) throw new NotFoundException('Mission field not found');

    const donations = await this.donationsRepository.find({
      where: { missionFieldId, status: DonationStatus.SUCCESSFUL },
    });
    const subscriptions = await this.subscriptionsRepository.find({
      where: { missionFieldId },
      relations: { missionFieldNeed: true },
    });

    const totalRaised = donations.reduce((sum, d) => sum + Number(d.amount), 0);
    const donationCountByNeed = new Map<string, number>();
    for (const donation of donations) {
      if (!donation.missionFieldNeedId) continue;
      donationCountByNeed.set(
        donation.missionFieldNeedId,
        (donationCountByNeed.get(donation.missionFieldNeedId) ?? 0) + 1,
      );
    }

    const subscriptionsByNeed = new Map<string, PaidSubscription[]>();
    for (const subscription of subscriptions) {
      if (!subscription.missionFieldNeedId) continue;
      const list =
        subscriptionsByNeed.get(subscription.missionFieldNeedId) ?? [];
      list.push(subscription);
      subscriptionsByNeed.set(subscription.missionFieldNeedId, list);
    }

    return {
      missionFieldId: missionField.id,
      missionFieldName: missionField.name,
      totalRaised,
      donationCount: donations.length,
      needs: missionField.needs.map((need) => {
        const needSubscriptions = subscriptionsByNeed.get(need.id) ?? [];
        return {
          id: need.id,
          description: need.description,
          type: need.type,
          targetAmount: Number(need.targetAmount),
          amountRaised: Number(need.amountRaised),
          status: need.status,
          verificationStatus: need.verificationStatus,
          donationCount: donationCountByNeed.get(need.id) ?? 0,
          subscriptions: this.subscriptionBreakdown(needSubscriptions),
        };
      }),
      subscriptions: this.subscriptionBreakdown(subscriptions),
    };
  }

  async missionFieldTrends(missionFieldId: string) {
    const donations = await this.donationsRepository.find({
      where: { missionFieldId, status: DonationStatus.SUCCESSFUL },
      order: { createdAt: 'ASC' },
    });

    const byMonth = new Map<string, number>();
    for (const donation of donations) {
      const key = donation.createdAt.toISOString().slice(0, 7);
      byMonth.set(key, (byMonth.get(key) ?? 0) + Number(donation.amount));
    }

    return {
      missionFieldId,
      series: [...byMonth.entries()].map(([month, total]) => ({
        month,
        total,
      })),
    };
  }

  async missionFieldNeedAnalytics(missionFieldId: string, needId: string) {
    const need = await this.needsRepository.findOne({ where: { id: needId } });
    if (!need || need.missionFieldId !== missionFieldId) {
      throw new NotFoundException('Mission field need not found');
    }

    const donations = await this.donationsRepository.find({
      where: {
        missionFieldId,
        missionFieldNeedId: needId,
        status: DonationStatus.SUCCESSFUL,
      },
      order: { createdAt: 'ASC' },
    });
    const subscriptions = await this.subscriptionsRepository.find({
      where: { missionFieldId, missionFieldNeedId: needId },
    });

    const totalRaised = donations.reduce((sum, d) => sum + Number(d.amount), 0);
    const byMonth = new Map<string, number>();
    for (const donation of donations) {
      const key = donation.createdAt.toISOString().slice(0, 7);
      byMonth.set(key, (byMonth.get(key) ?? 0) + Number(donation.amount));
    }

    return {
      missionFieldId,
      missionFieldNeedId: needId,
      need: {
        id: need.id,
        description: need.description,
        type: need.type,
        targetAmount: Number(need.targetAmount),
        amountRaised: Number(need.amountRaised),
        status: need.status,
        verificationStatus: need.verificationStatus,
      },
      totalRaised,
      donationCount: donations.length,
      series: [...byMonth.entries()].map(([month, total]) => ({
        month,
        total,
      })),
      subscriptions: this.subscriptionBreakdown(subscriptions),
    };
  }

  private subscriptionBreakdown(
    subscriptions: PaidSubscription[],
  ): SubscriptionBreakdown {
    const active = subscriptions.filter(
      (subscription) => subscription.status === SubscriptionStatus.ACTIVE,
    );

    return {
      total: subscriptions.length,
      byStatus: this.statusCounts(subscriptions),
      activeCount: active.length,
      pastDueCount: subscriptions.filter(
        (subscription) => subscription.status === SubscriptionStatus.PAST_DUE,
      ).length,
      monthlyRecurringAmount: active.reduce(
        (sum, subscription) => sum + this.monthlyEquivalent(subscription),
        0,
      ),
    };
  }

  private subscriptionBreakdownByMissionField(
    subscriptions: PaidSubscription[],
  ) {
    const byField = new Map<
      string,
      {
        missionFieldId: string;
        name: string;
        activeCount: number;
        monthlyRecurringAmount: number;
      }
    >();

    for (const subscription of subscriptions) {
      const key = subscription.missionFieldId;
      const entry = byField.get(key) ?? {
        missionFieldId: key,
        name: subscription.missionField?.name ?? key,
        activeCount: 0,
        monthlyRecurringAmount: 0,
      };
      entry.activeCount += 1;
      entry.monthlyRecurringAmount += this.monthlyEquivalent(subscription);
      byField.set(key, entry);
    }

    return [...byField.values()].sort(
      (a, b) => b.monthlyRecurringAmount - a.monthlyRecurringAmount,
    );
  }

  private subscriptionBreakdownByNeed(subscriptions: PaidSubscription[]) {
    const byNeed = new Map<
      string,
      {
        missionFieldNeedId: string;
        missionFieldId: string;
        description: string;
        activeCount: number;
        monthlyRecurringAmount: number;
      }
    >();

    for (const subscription of subscriptions) {
      if (!subscription.missionFieldNeedId) continue;
      const key = subscription.missionFieldNeedId;
      const entry = byNeed.get(key) ?? {
        missionFieldNeedId: key,
        missionFieldId: subscription.missionFieldId,
        description: subscription.missionFieldNeed?.description ?? key,
        activeCount: 0,
        monthlyRecurringAmount: 0,
      };
      entry.activeCount += 1;
      entry.monthlyRecurringAmount += this.monthlyEquivalent(subscription);
      byNeed.set(key, entry);
    }

    return [...byNeed.values()].sort(
      (a, b) => b.monthlyRecurringAmount - a.monthlyRecurringAmount,
    );
  }

  private statusCounts(
    subscriptions: PaidSubscription[],
  ): SubscriptionStatusCounts {
    const counts: SubscriptionStatusCounts = {
      [SubscriptionStatus.PENDING]: 0,
      [SubscriptionStatus.ACTIVE]: 0,
      [SubscriptionStatus.PAST_DUE]: 0,
      [SubscriptionStatus.CANCELLED]: 0,
    };
    for (const subscription of subscriptions) {
      counts[subscription.status] += 1;
    }
    return counts;
  }

  private monthlyEquivalent(subscription: PaidSubscription): number {
    const amount = Number(subscription.amount);
    switch (subscription.interval) {
      case SubscriptionBillingInterval.WEEKLY:
        return (amount * 52) / 12;
      case SubscriptionBillingInterval.QUARTERLY:
        return amount / 3;
      case SubscriptionBillingInterval.YEARLY:
        return amount / 12;
      case SubscriptionBillingInterval.MONTHLY:
      default:
        return amount;
    }
  }
}
