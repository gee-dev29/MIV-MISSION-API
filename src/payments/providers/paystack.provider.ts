import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import * as crypto from 'crypto';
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

type UnknownRecord = Record<string, unknown>;

@Injectable()
export class PaystackProvider implements PaymentProvider {
  private readonly secretKey: string;
  private readonly baseUrl = 'https://api.paystack.co';

  constructor(private readonly configService: ConfigService) {
    this.secretKey =
      this.configService.get<string>('PAYSTACK_SECRET_KEY') ?? '';
  }

  async createCheckout(donation: Donation): Promise<CheckoutResult> {
    if (!this.secretKey) {
      throw new ServiceUnavailableException('Paystack is not configured');
    }

    const response = await axios.post<{
      data: { authorization_url: string; reference: string };
    }>(
      `${this.baseUrl}/transaction/initialize`,
      {
        email: donation.donorEmail,
        amount: Math.round(Number(donation.amount) * 100),
        currency: donation.currency,
        reference: donation.reference,
        callback_url: `${process.env.FRONTEND_URL ?? ''}/donations/${donation.reference}`,
      },
      { headers: { Authorization: `Bearer ${this.secretKey}` } },
    );

    return {
      checkoutUrl: response.data.data.authorization_url,
      providerReference: response.data.data.reference,
    };
  }

  verifyWebhookSignature(
    rawBody: Buffer,
    headers: Record<string, string>,
  ): boolean {
    if (!this.secretKey) return false;

    const hash = crypto
      .createHmac('sha512', this.secretKey)
      .update(rawBody)
      .digest('hex');
    return hash === headers['x-paystack-signature'];
  }

  parseWebhookEvent(rawBody: Buffer): ParsedWebhookEvent {
    const payload = JSON.parse(rawBody.toString('utf8')) as {
      event?: unknown;
      data?: { reference?: unknown; amount?: unknown };
    };
    const eventType =
      typeof payload.event === 'string' ? payload.event : 'charge.success';
    const providerReference =
      typeof payload.data?.reference === 'string' ? payload.data.reference : '';
    const status =
      eventType === 'charge.success'
        ? 'successful'
        : eventType === 'charge.failed'
          ? 'failed'
          : 'other';

    // Paystack sends amounts in the smallest currency unit (kobo/cents); the
    // raw payload is kept untouched for audit, but expose the amount in major
    // units so it matches donations.amount.
    const rawAmount = payload.data?.amount;
    const amount =
      typeof rawAmount === 'number' && Number.isFinite(rawAmount)
        ? rawAmount / 100
        : undefined;

    return {
      providerReference,
      eventType,
      status,
      amount,
      rawPayload: payload as UnknownRecord,
    };
  }

  async createSubscriptionCheckout(
    subscription: PaidSubscription,
  ): Promise<SubscriptionCheckoutResult> {
    if (!this.secretKey) {
      throw new ServiceUnavailableException('Paystack is not configured');
    }

    const planCode = await this.createPlan(subscription);

    const response = await axios.post<{
      data: { authorization_url: string; reference: string };
    }>(
      `${this.baseUrl}/transaction/initialize`,
      {
        email: subscription.donorEmail,
        amount: Math.round(Number(subscription.amount) * 100),
        currency: subscription.currency,
        reference: subscription.reference,
        plan: planCode,
        callback_url: `${process.env.FRONTEND_URL ?? ''}/subscriptions/${subscription.reference}`,
        metadata: JSON.stringify({
          reference: subscription.reference,
          subscriptionId: subscription.id,
        }),
      },
      { headers: { Authorization: `Bearer ${this.secretKey}` } },
    );

    return {
      checkoutUrl: response.data.data.authorization_url,
      providerSubscriptionId: response.data.data.reference,
    };
  }

  async cancelSubscription(subscription: PaidSubscription): Promise<void> {
    const providerId = subscription.providerSubscriptionId;
    if (!this.secretKey || !providerId?.startsWith('SUB_')) return;
    if (!subscription.providerEmailToken) return;

    await axios.post(
      `${this.baseUrl}/subscription/disable`,
      {
        code: providerId,
        token: subscription.providerEmailToken,
      },
      { headers: { Authorization: `Bearer ${this.secretKey}` } },
    );
  }

  parseSubscriptionEvent(rawBody: Buffer): ParsedSubscriptionEvent | null {
    const payload = JSON.parse(rawBody.toString('utf8')) as {
      event?: unknown;
      data?: UnknownRecord;
    };
    const eventType = typeof payload.event === 'string' ? payload.event : '';
    const data = payload.data ?? {};

    let providerSubscriptionId = '';
    let status: ParsedSubscriptionEvent['status'] = 'other';
    let amount: number | undefined;
    let currentPeriodEnd: Date | undefined;
    let reference: string | undefined;
    let providerChargeId: string | undefined;
    let providerEmailToken: string | undefined;
    let providerPlanCode: string | undefined;
    let providerCustomerId: string | undefined;
    let customerEmail: string | undefined;

    if (eventType === 'subscription.create') {
      providerSubscriptionId = this.pickString(data.subscription_code) ?? '';
      providerEmailToken = this.pickString(data.email_token);
      providerPlanCode = this.pickString(this.asRecord(data.plan)?.plan_code);
      providerCustomerId = this.paystackCustomerId(data.customer);
      customerEmail = this.paystackCustomerEmail(data.customer);
      reference = this.paystackReference(data);
      status = 'active';
      amount = this.paystackAmount(data.amount);
      currentPeriodEnd = this.paystackDate(data.next_payment_date);
      providerChargeId = providerSubscriptionId
        ? `subscription.create:${providerSubscriptionId}`
        : undefined;
    } else if (eventType === 'invoice.update') {
      const subscription = this.asRecord(data.subscription);
      providerSubscriptionId = this.paystackSubscriptionCode(data);
      const paid = data.paid === true;
      status = paid ? 'active' : 'other';
      amount = this.paystackAmount(data.amount);
      currentPeriodEnd = this.paystackDate(data.period_end);
      providerPlanCode =
        this.pickString(this.asRecord(subscription?.plan)?.plan_code) ??
        this.pickString(this.asRecord(data.plan)?.plan_code);
      providerCustomerId = this.paystackCustomerId(data.customer);
      customerEmail = this.paystackCustomerEmail(data.customer);
      reference =
        this.paystackReference(data) ??
        this.paystackReference(subscription ?? {});
      if (paid) {
        providerChargeId =
          this.pickString(this.asRecord(data.transaction)?.reference) ??
          this.pickString(data.id) ??
          (providerSubscriptionId && currentPeriodEnd
            ? `${providerSubscriptionId}:${currentPeriodEnd.toISOString()}`
            : undefined);
      }
    } else if (eventType === 'invoice.payment_failed') {
      const subscription = this.asRecord(data.subscription);
      providerSubscriptionId = this.paystackSubscriptionCode(data);
      status = 'past_due';
      amount = this.paystackAmount(data.amount);
      currentPeriodEnd = this.paystackDate(data.period_end);
      providerPlanCode =
        this.pickString(this.asRecord(subscription?.plan)?.plan_code) ??
        this.pickString(this.asRecord(data.plan)?.plan_code);
      providerCustomerId = this.paystackCustomerId(data.customer);
      customerEmail = this.paystackCustomerEmail(data.customer);
      reference =
        this.paystackReference(data) ??
        this.paystackReference(subscription ?? {});
    } else if (
      eventType === 'subscription.not_renew' ||
      eventType === 'subscription.disable'
    ) {
      providerSubscriptionId = this.pickString(data.subscription_code) ?? '';
      status = 'cancelled';
      currentPeriodEnd = this.paystackDate(data.next_payment_date);
      providerPlanCode = this.pickString(this.asRecord(data.plan)?.plan_code);
      providerCustomerId = this.paystackCustomerId(data.customer);
      customerEmail = this.paystackCustomerEmail(data.customer);
      reference = this.paystackReference(data);
    } else {
      return null;
    }

    if (!providerSubscriptionId) return null;

    return {
      providerSubscriptionId,
      reference,
      eventType,
      status,
      amount,
      currentPeriodEnd,
      providerChargeId,
      providerEmailToken,
      providerPlanCode,
      providerCustomerId,
      customerEmail,
      rawPayload: payload as UnknownRecord,
    };
  }

  private async createPlan(subscription: PaidSubscription): Promise<string> {
    const response = await axios.post<{ data: { plan_code: string } }>(
      `${this.baseUrl}/plan`,
      {
        name: `MIV ${subscription.interval} support`,
        description: subscription.reference,
        interval: this.paystackInterval(subscription.interval),
        amount: Math.round(Number(subscription.amount) * 100),
        currency: subscription.currency,
        send_invoices: false,
        send_sms: false,
      },
      { headers: { Authorization: `Bearer ${this.secretKey}` } },
    );
    return response.data.data.plan_code;
  }

  private paystackInterval(interval: SubscriptionBillingInterval): string {
    switch (interval) {
      case SubscriptionBillingInterval.WEEKLY:
        return 'weekly';
      case SubscriptionBillingInterval.QUARTERLY:
        return 'quarterly';
      case SubscriptionBillingInterval.YEARLY:
        return 'annually';
      case SubscriptionBillingInterval.MONTHLY:
      default:
        return 'monthly';
    }
  }

  private paystackSubscriptionCode(data: UnknownRecord): string {
    const subscription = this.asRecord(data.subscription);
    return (
      this.pickString(subscription?.subscription_code) ??
      this.pickString(data.subscription_code) ??
      this.pickString(subscription?.code) ??
      ''
    );
  }

  private paystackReference(data: UnknownRecord): string | undefined {
    const metadataReference = this.metadataReference(data.metadata);
    if (metadataReference) return metadataReference;

    const plan = this.asRecord(data.plan);
    const subscription = this.asRecord(data.subscription);
    const subscriptionPlan = this.asRecord(subscription?.plan);
    const planText = [
      this.pickString(plan?.description),
      this.pickString(plan?.name),
      this.pickString(subscriptionPlan?.description),
      this.pickString(subscriptionPlan?.name),
    ]
      .filter(
        (value): value is string =>
          typeof value === 'string' && value.length > 0,
      )
      .join(' ');

    return planText.match(/MIV-SUB-[0-9A-F]{8}/i)?.[0]?.toUpperCase();
  }

  private metadataReference(metadata: unknown): string | undefined {
    let parsed: unknown = metadata;
    if (typeof parsed === 'string') {
      try {
        parsed = JSON.parse(parsed);
      } catch {
        return undefined;
      }
    }
    const reference = this.asRecord(parsed)?.reference;
    return typeof reference === 'string' && reference.length > 0
      ? reference
      : undefined;
  }

  private paystackCustomerEmail(customer: unknown): string | undefined {
    if (typeof customer === 'string' && customer.includes('@')) {
      return customer;
    }
    return this.pickString(this.asRecord(customer)?.email);
  }

  private paystackCustomerId(customer: unknown): string | undefined {
    if (typeof customer === 'string' && !customer.includes('@')) {
      return customer;
    }
    const record = this.asRecord(customer);
    return (
      this.pickString(record?.customer_code) ?? this.pickString(record?.id)
    );
  }

  private paystackAmount(amount: unknown): number | undefined {
    return typeof amount === 'number' && Number.isFinite(amount)
      ? amount / 100
      : undefined;
  }

  private paystackDate(value: unknown): Date | undefined {
    if (typeof value !== 'string' && typeof value !== 'number') {
      return undefined;
    }
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? undefined : date;
  }

  private asRecord(value: unknown): UnknownRecord | undefined {
    return typeof value === 'object' && value !== null
      ? (value as UnknownRecord)
      : undefined;
  }

  private pickString(value: unknown): string | undefined {
    return typeof value === 'string' && value.length > 0 ? value : undefined;
  }
}
