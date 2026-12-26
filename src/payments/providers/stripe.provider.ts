import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import {
  CheckoutResult,
  ParsedWebhookEvent,
  ParsedSubscriptionEvent,
  PaymentProvider,
  SubscriptionCheckoutResult,
} from '../interfaces/payment-provider.interface';
import { Donation } from '../../donations/entities/donation.entity';
import {
  PaidSubscription,
  SubscriptionBillingInterval,
} from '../../newsletter-subscriptions/entities/paid-subscription.entity';

@Injectable()
export class StripeProvider implements PaymentProvider {
  private stripeClient: Stripe | null = null;
  private readonly apiKey: string;
  private readonly webhookSecret: string;

  constructor(private readonly configService: ConfigService) {
    this.apiKey = this.configService.get<string>('STRIPE_SECRET_KEY') ?? '';
    this.webhookSecret =
      this.configService.get<string>('STRIPE_WEBHOOK_SECRET') ?? '';
  }

  private get stripe(): Stripe {
    if (!this.apiKey) {
      throw new ServiceUnavailableException('Stripe is not configured');
    }
    if (!this.stripeClient) {
      this.stripeClient = new Stripe(this.apiKey);
    }
    return this.stripeClient;
  }

  async createCheckout(donation: Donation): Promise<CheckoutResult> {
    const session = await this.stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: donation.donorEmail,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: donation.currency.toLowerCase(),
            unit_amount: Math.round(Number(donation.amount) * 100),
            product_data: {
              name: `Donation (${donation.reference})`,
            },
          },
        },
      ],
      client_reference_id: donation.reference,
      success_url: `${process.env.FRONTEND_URL ?? ''}/donations/${donation.reference}?status=success`,
      cancel_url: `${process.env.FRONTEND_URL ?? ''}/donations/${donation.reference}?status=cancelled`,
    });

    return {
      checkoutUrl: session.url ?? '',
      providerReference: session.id,
    };
  }

  verifyWebhookSignature(
    rawBody: Buffer,
    headers: Record<string, string>,
  ): boolean {
    try {
      this.stripe.webhooks.constructEvent(
        rawBody,
        headers['stripe-signature'],
        this.webhookSecret,
      );
      return true;
    } catch {
      return false;
    }
  }

  async createSubscriptionCheckout(
    subscription: PaidSubscription,
  ): Promise<SubscriptionCheckoutResult> {
    const session = await this.stripe.checkout.sessions.create({
      mode: 'subscription',
      customer_email: subscription.donorEmail,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: subscription.currency.toLowerCase(),
            unit_amount: Math.round(Number(subscription.amount) * 100),
            recurring: this.stripeRecurring(subscription.interval),
            product_data: {
              name: `MIV ${subscription.interval} support (${subscription.reference})`,
            },
          },
        },
      ],
      client_reference_id: subscription.reference,
      metadata: {
        reference: subscription.reference,
      },
      subscription_data: {
        metadata: {
          subscriptionId: subscription.id,
          reference: subscription.reference,
        },
      },
      success_url: `${process.env.FRONTEND_URL ?? ''}/subscriptions/${subscription.reference}?status=success`,
      cancel_url: `${process.env.FRONTEND_URL ?? ''}/subscriptions/${subscription.reference}?status=cancelled`,
    });

    return {
      checkoutUrl: session.url ?? '',
      providerSubscriptionId: session.id,
      providerCustomerId:
        typeof session.customer === 'string' ? session.customer : undefined,
    };
  }

  async cancelSubscription(subscription: PaidSubscription): Promise<void> {
    const providerId = subscription.providerSubscriptionId;
    if (!providerId) return;

    if (providerId.startsWith('cs_')) {
      await this.stripe.checkout.sessions.expire(providerId);
      return;
    }

    if (providerId.startsWith('sub_')) {
      await this.stripe.subscriptions.cancel(providerId);
    }
  }

  parseSubscriptionEvent(
    rawBody: Buffer,
    headers: Record<string, string>,
  ): ParsedSubscriptionEvent | null {
    const event = this.stripe.webhooks.constructEvent(
      rawBody,
      headers['stripe-signature'],
      this.webhookSecret,
    );

    const object = event.data.object as unknown as Record<string, unknown>;
    const isSubscriptionCheckout =
      event.type === 'checkout.session.completed' &&
      this.pickString(object.mode) === 'subscription';
    const isSubscriptionEvent =
      event.type.startsWith('customer.subscription.') ||
      event.type === 'invoice.payment_succeeded' ||
      event.type === 'invoice.payment_failed';

    if (!isSubscriptionCheckout && !isSubscriptionEvent) {
      return null;
    }

    const providerSubscriptionId = this.stripeSubscriptionId(object);
    if (!providerSubscriptionId) return null;

    const reference = this.stripeReference(object);
    const status = this.stripeSubscriptionStatus(event.type, object);
    const amount = this.stripeAmount(object);
    const currentPeriodEnd = this.stripeCurrentPeriodEnd(object);
    const providerCustomerId = this.stripeCustomerId(object);

    return {
      providerSubscriptionId,
      reference,
      eventType: event.type,
      status,
      amount,
      currentPeriodEnd,
      providerChargeId:
        event.type === 'invoice.payment_succeeded' &&
        typeof object.id === 'string'
          ? object.id
          : undefined,
      providerCustomerId,
      customerEmail: this.stripeCustomerEmail(object),
      rawPayload: event as unknown as Record<string, any>,
    };
  }

  private stripeRecurring(interval: SubscriptionBillingInterval): {
    interval: 'week' | 'month' | 'year';
    interval_count: number;
  } {
    switch (interval) {
      case SubscriptionBillingInterval.WEEKLY:
        return { interval: 'week', interval_count: 1 };
      case SubscriptionBillingInterval.QUARTERLY:
        return { interval: 'month', interval_count: 3 };
      case SubscriptionBillingInterval.YEARLY:
        return { interval: 'year', interval_count: 1 };
      case SubscriptionBillingInterval.MONTHLY:
      default:
        return { interval: 'month', interval_count: 1 };
    }
  }

  private stripeSubscriptionId(
    object: Record<string, unknown>,
  ): string | undefined {
    const subscription = object.subscription;
    if (typeof subscription === 'string') return subscription;
    const subscriptionRecord = this.asRecord(subscription);
    if (subscriptionRecord && typeof subscriptionRecord.id === 'string') {
      return subscriptionRecord.id;
    }
    if (
      this.pickString(object.object) === 'subscription' &&
      typeof object.id === 'string'
    ) {
      return object.id;
    }

    const parent = this.asRecord(object.parent);
    const subscriptionDetails = this.asRecord(parent?.subscription_details);
    const parentSubscription = subscriptionDetails?.subscription;
    if (typeof parentSubscription === 'string') return parentSubscription;
    const parentSubscriptionRecord = this.asRecord(parentSubscription);
    if (
      parentSubscriptionRecord &&
      typeof parentSubscriptionRecord.id === 'string'
    ) {
      return parentSubscriptionRecord.id;
    }

    return undefined;
  }

  private stripeReference(object: Record<string, unknown>): string | undefined {
    const metadata = this.asRecord(object.metadata);
    const subscriptionDetails = this.asRecord(object.subscription_details);
    const subscriptionDetailsMetadata = this.asRecord(
      subscriptionDetails?.metadata,
    );
    const parent = this.asRecord(object.parent);
    const parentSubscriptionDetails = this.asRecord(
      parent?.subscription_details,
    );
    const parentMetadata = this.asRecord(parentSubscriptionDetails?.metadata);

    const candidates = [
      object.client_reference_id,
      metadata?.reference,
      subscriptionDetailsMetadata?.reference,
      parentMetadata?.reference,
    ];
    return candidates.find(
      (value): value is string => typeof value === 'string' && value.length > 0,
    );
  }

  private stripeSubscriptionStatus(
    eventType: string,
    object: Record<string, unknown>,
  ): ParsedSubscriptionEvent['status'] {
    if (eventType === 'checkout.session.completed') {
      return this.pickString(object.payment_status) === 'paid'
        ? 'active'
        : 'other';
    }
    if (eventType === 'invoice.payment_succeeded') return 'active';
    if (eventType === 'invoice.payment_failed') return 'past_due';
    if (eventType === 'customer.subscription.deleted') return 'cancelled';
    if (eventType.startsWith('customer.subscription.')) {
      const status = this.pickString(object.status);
      if (status === 'active' || status === 'trialing') return 'active';
      if (status === 'past_due' || status === 'unpaid') return 'past_due';
    }
    return 'other';
  }

  private stripeAmount(object: Record<string, unknown>): number | undefined {
    const candidates = [object.amount_paid, object.amount_total];
    const value = candidates.find(
      (candidate): candidate is number =>
        typeof candidate === 'number' && Number.isFinite(candidate),
    );
    return value !== undefined ? value / 100 : undefined;
  }

  private stripeCurrentPeriodEnd(
    object: Record<string, unknown>,
  ): Date | undefined {
    const firstItem = this.asRecord(
      this.asArray(this.asRecord(object.items)?.data)?.[0],
    );
    const firstLine = this.asRecord(
      this.asArray(this.asRecord(object.lines)?.data)?.[0],
    );
    const period = this.asRecord(firstLine?.period);
    const candidates = [
      object.current_period_end,
      firstItem?.current_period_end,
      period?.end,
      object.period_end,
    ];
    const seconds = candidates.find(
      (candidate): candidate is number =>
        typeof candidate === 'number' && Number.isFinite(candidate),
    );
    return seconds !== undefined ? new Date(seconds * 1000) : undefined;
  }

  private stripeCustomerId(
    object: Record<string, unknown>,
  ): string | undefined {
    const customer = object.customer;
    if (typeof customer === 'string') return customer;
    const customerRecord = this.asRecord(customer);
    if (customerRecord && typeof customerRecord.id === 'string') {
      return customerRecord.id;
    }
    return undefined;
  }

  private stripeCustomerEmail(
    object: Record<string, unknown>,
  ): string | undefined {
    const candidates = [
      this.asRecord(object.customer_details)?.email,
      object.customer_email,
      this.asRecord(object.customer)?.email,
    ];
    return candidates.find(
      (value): value is string => typeof value === 'string' && value.length > 0,
    );
  }

  private asRecord(value: unknown): Record<string, unknown> | undefined {
    return typeof value === 'object' && value !== null
      ? (value as Record<string, unknown>)
      : undefined;
  }

  private asArray(value: unknown): unknown[] | undefined {
    return Array.isArray(value) ? value : undefined;
  }

  private pickString(value: unknown): string | undefined {
    return typeof value === 'string' && value.length > 0 ? value : undefined;
  }

  parseWebhookEvent(
    rawBody: Buffer,
    headers: Record<string, string>,
  ): ParsedWebhookEvent {
    const event = this.stripe.webhooks.constructEvent(
      rawBody,
      headers['stripe-signature'],
      this.webhookSecret,
    );
    const session = event.data.object as Stripe.Checkout.Session;
    const status =
      event.type === 'checkout.session.async_payment_succeeded' ||
      (event.type === 'checkout.session.completed' &&
        session.payment_status === 'paid')
        ? 'successful'
        : event.type === 'checkout.session.expired' ||
            event.type === 'checkout.session.async_payment_failed'
          ? 'failed'
          : 'other';

    // Stripe sends `amount_total` in the smallest currency unit (cents); the raw
    // payload is kept untouched for audit, but expose the amount in major units
    // so it matches donations.amount.
    const amount =
      typeof session.amount_total === 'number' &&
      Number.isFinite(session.amount_total)
        ? session.amount_total / 100
        : undefined;

    return {
      providerReference: session.id,
      eventType: event.type,
      status,
      amount,
      rawPayload: event,
    };
  }
}
