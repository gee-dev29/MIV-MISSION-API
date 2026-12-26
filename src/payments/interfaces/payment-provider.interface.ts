import { Donation } from '../../donations/entities/donation.entity';
import { PaidSubscription } from '../../newsletter-subscriptions/entities/paid-subscription.entity';

export interface CheckoutResult {
  checkoutUrl: string;
  providerReference: string;
}

export interface ParsedWebhookEvent {
  providerReference: string;
  eventType: string;
  status: 'successful' | 'failed' | 'other';
  /** Amount in major currency units (e.g. 30.00 for NGN 30), when the event carries one. */
  amount?: number;
  rawPayload: Record<string, any>;
}

export interface SubscriptionCheckoutResult {
  checkoutUrl: string;
  providerSubscriptionId: string;
  providerCustomerId?: string;
}

export interface ParsedSubscriptionEvent {
  providerSubscriptionId: string;
  /** Our subscription reference (client_reference_id / metadata), when present. */
  reference?: string;
  eventType: string;
  status: 'active' | 'past_due' | 'cancelled' | 'other';
  /** Amount in major currency units, when the event carries one. */
  amount?: number;
  currentPeriodEnd?: Date;
  /** Provider id for the specific charge/invoice that succeeded, for idempotent donation recording. */
  providerChargeId?: string;
  /** Paystack email token required to disable the subscription later. */
  providerEmailToken?: string;
  /** Customer email/code reported by the provider, used as a conservative fallback matcher. */
  customerEmail?: string;
  /** Provider plan/subscription plan code, when the event exposes it. */
  providerPlanCode?: string;
  /** Provider customer id/code, when the event exposes it. */
  providerCustomerId?: string;
  rawPayload: Record<string, any>;
}

export interface PaymentProvider {
  createCheckout(donation: Donation): Promise<CheckoutResult>;
  verifyWebhookSignature(
    rawBody: Buffer,
    headers: Record<string, string>,
  ): boolean;
  parseWebhookEvent(
    rawBody: Buffer,
    headers: Record<string, string>,
  ): ParsedWebhookEvent;
  createSubscriptionCheckout(
    subscription: PaidSubscription,
  ): Promise<SubscriptionCheckoutResult>;
  cancelSubscription(subscription: PaidSubscription): Promise<void>;
  parseSubscriptionEvent?(
    rawBody: Buffer,
    headers: Record<string, string>,
  ): ParsedSubscriptionEvent | null;
}
