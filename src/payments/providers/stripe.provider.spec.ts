import { ConfigService } from '@nestjs/config';
import { StripeProvider } from './stripe.provider';
import { PaidSubscription } from '../../newsletter-subscriptions/entities/paid-subscription.entity';
import { SubscriptionBillingInterval } from '../../newsletter-subscriptions/entities/paid-subscription.entity';

type SessionCreateParams = {
  mode?: string;
  client_reference_id?: string;
  metadata?: Record<string, string>;
  subscription_data?: { metadata?: Record<string, string> };
  line_items?: Array<{
    price_data?: { recurring?: { interval?: string; interval_count?: number } };
  }>;
};

describe('StripeProvider subscriptions', () => {
  let provider: StripeProvider;
  let stripeClient: {
    checkout: {
      sessions: {
        create: jest.Mock;
        expire: jest.Mock;
      };
    };
    subscriptions: {
      cancel: jest.Mock;
    };
    webhooks: {
      constructEvent: jest.Mock;
    };
  };

  beforeEach(() => {
    provider = new StripeProvider({
      get: jest.fn((key: string) => {
        const values: Record<string, string> = {
          STRIPE_SECRET_KEY: 'sk_test_stripe',
          STRIPE_WEBHOOK_SECRET: 'whsec_test',
        };
        return values[key];
      }),
    } as unknown as ConfigService);

    stripeClient = {
      checkout: {
        sessions: {
          create: jest.fn(),
          expire: jest.fn(),
        },
      },
      subscriptions: {
        cancel: jest.fn(),
      },
      webhooks: {
        constructEvent: jest.fn(),
      },
    };
    (provider as unknown as { stripeClient: unknown }).stripeClient =
      stripeClient;
  });

  it('creates quarterly subscription checkouts with interval_count and reference metadata', async () => {
    let capturedParams: SessionCreateParams | undefined;
    stripeClient.checkout.sessions.create.mockImplementation(
      (params: unknown) => {
        capturedParams = params as SessionCreateParams;
        return Promise.resolve({
          id: 'cs_test_123',
          url: 'https://checkout.stripe.com/cs_test_123',
          customer: 'cus_123',
        });
      },
    );

    const subscription = {
      id: 'subscription-1',
      reference: 'MIV-SUB-ABC12345',
      donorEmail: 'jane@example.com',
      amount: 90,
      currency: 'USD',
      interval: SubscriptionBillingInterval.QUARTERLY,
    } as PaidSubscription;

    const result = await provider.createSubscriptionCheckout(subscription);

    expect(result.providerSubscriptionId).toBe('cs_test_123');
    expect(capturedParams?.mode).toBe('subscription');
    expect(capturedParams?.client_reference_id).toBe('MIV-SUB-ABC12345');
    expect(capturedParams?.metadata).toEqual({
      reference: 'MIV-SUB-ABC12345',
    });
    expect(capturedParams?.subscription_data?.metadata).toEqual({
      subscriptionId: 'subscription-1',
      reference: 'MIV-SUB-ABC12345',
    });
    expect(capturedParams?.line_items?.[0]?.price_data?.recurring).toEqual({
      interval: 'month',
      interval_count: 3,
    });
  });

  it('parses customer.subscription.created with item-level period end', () => {
    stripeClient.webhooks.constructEvent.mockReturnValue({
      type: 'customer.subscription.created',
      data: {
        object: {
          id: 'sub_123',
          object: 'subscription',
          status: 'active',
          customer: 'cus_123',
          metadata: { reference: 'MIV-SUB-ABC12345' },
          items: { data: [{ current_period_end: 1767225600 }] },
        },
      },
    });

    const event = provider.parseSubscriptionEvent(Buffer.from('{}'), {
      'stripe-signature': 'sig',
    });

    expect(event).toMatchObject({
      providerSubscriptionId: 'sub_123',
      reference: 'MIV-SUB-ABC12345',
      eventType: 'customer.subscription.created',
      status: 'active',
      providerCustomerId: 'cus_123',
    });
    expect(event?.currentPeriodEnd).toEqual(new Date(1767225600 * 1000));
    expect(event?.providerChargeId).toBeUndefined();
  });

  it('parses invoice.payment_succeeded as a charge with invoice id', () => {
    stripeClient.webhooks.constructEvent.mockReturnValue({
      type: 'invoice.payment_succeeded',
      data: {
        object: {
          id: 'in_123',
          subscription: 'sub_123',
          amount_paid: 3000,
          customer_details: { email: 'jane@example.com' },
          parent: {
            subscription_details: {
              metadata: { reference: 'MIV-SUB-ABC12345' },
            },
          },
          lines: { data: [{ period: { end: 1767225600 } }] },
        },
      },
    });

    const event = provider.parseSubscriptionEvent(Buffer.from('{}'), {
      'stripe-signature': 'sig',
    });

    expect(event).toMatchObject({
      providerSubscriptionId: 'sub_123',
      reference: 'MIV-SUB-ABC12345',
      eventType: 'invoice.payment_succeeded',
      status: 'active',
      amount: 30,
      providerChargeId: 'in_123',
      customerEmail: 'jane@example.com',
    });
    expect(event?.currentPeriodEnd).toEqual(new Date(1767225600 * 1000));
  });

  it('expires checkout sessions and cancels subscription ids appropriately', async () => {
    await provider.cancelSubscription({
      providerSubscriptionId: 'cs_test_123',
    } as PaidSubscription);
    expect(stripeClient.checkout.sessions.expire).toHaveBeenCalledWith(
      'cs_test_123',
    );
    expect(stripeClient.subscriptions.cancel).not.toHaveBeenCalled();

    await provider.cancelSubscription({
      providerSubscriptionId: 'sub_123',
    } as PaidSubscription);
    expect(stripeClient.subscriptions.cancel).toHaveBeenCalledWith('sub_123');
  });
});
