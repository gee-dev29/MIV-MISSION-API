import { ConfigService } from '@nestjs/config';
import { PaystackProvider } from './paystack.provider';
import {
  PaidSubscription,
  SubscriptionBillingInterval,
} from '../../newsletter-subscriptions/entities/paid-subscription.entity';

jest.mock('axios', () => ({
  __esModule: true,
  default: { post: jest.fn() },
}));

type AxiosPostMock = jest.MockedFunction<
  (url: string, data?: unknown, config?: unknown) => Promise<unknown>
>;

describe('PaystackProvider subscriptions', () => {
  let provider: PaystackProvider;
  let mockedAxiosPost: AxiosPostMock;

  beforeEach(() => {
    mockedAxiosPost = jest.requireMock<{
      default: { post: AxiosPostMock };
    }>('axios').default.post;
    jest.clearAllMocks();
    provider = new PaystackProvider({
      get: jest.fn((key: string) =>
        key === 'PAYSTACK_SECRET_KEY' ? 'sk_test_paystack' : undefined,
      ),
    } as unknown as ConfigService);
  });

  it('maps yearly subscriptions to Paystack annually plans and embeds the reference', async () => {
    mockedAxiosPost
      .mockResolvedValueOnce({
        data: { data: { plan_code: 'PLN_123' } },
      })
      .mockResolvedValueOnce({
        data: {
          data: {
            authorization_url: 'https://checkout.paystack.com/abc',
            reference: 'MIV-SUB-ABC12345',
          },
        },
      });

    const subscription = {
      id: 'subscription-1',
      reference: 'MIV-SUB-ABC12345',
      donorEmail: 'jane@example.com',
      amount: 120,
      currency: 'USD',
      interval: SubscriptionBillingInterval.YEARLY,
    } as PaidSubscription;

    const result = await provider.createSubscriptionCheckout(subscription);

    expect(result.providerSubscriptionId).toBe('MIV-SUB-ABC12345');
    expect(mockedAxiosPost).toHaveBeenNthCalledWith(
      1,
      'https://api.paystack.co/plan',
      expect.objectContaining({
        interval: 'annually',
        description: 'MIV-SUB-ABC12345',
        amount: 12000,
      }),
      expect.any(Object),
    );
    expect(mockedAxiosPost).toHaveBeenNthCalledWith(
      2,
      'https://api.paystack.co/transaction/initialize',
      expect.objectContaining({
        plan: 'PLN_123',
        reference: 'MIV-SUB-ABC12345',
        metadata: JSON.stringify({
          reference: 'MIV-SUB-ABC12345',
          subscriptionId: 'subscription-1',
        }),
      }),
      expect.any(Object),
    );
  });

  it('parses subscription.create with email token and reference', () => {
    const event = provider.parseSubscriptionEvent(
      Buffer.from(
        JSON.stringify({
          event: 'subscription.create',
          data: {
            subscription_code: 'SUB_123',
            email_token: 'email-token',
            amount: 3000,
            next_payment_date: '2026-02-01T00:00:00.000Z',
            plan: { plan_code: 'PLN_123', description: 'MIV-SUB-ABC12345' },
            customer: { email: 'jane@example.com', customer_code: 'CUS_123' },
          },
        }),
      ),
    );

    expect(event).toMatchObject({
      providerSubscriptionId: 'SUB_123',
      reference: 'MIV-SUB-ABC12345',
      status: 'active',
      amount: 30,
      providerEmailToken: 'email-token',
      providerPlanCode: 'PLN_123',
      providerCustomerId: 'CUS_123',
      customerEmail: 'jane@example.com',
      providerChargeId: 'subscription.create:SUB_123',
    });
    expect(event?.currentPeriodEnd).toEqual(
      new Date('2026-02-01T00:00:00.000Z'),
    );
  });

  it('parses paid invoice.update renewals with a charge id', () => {
    const event = provider.parseSubscriptionEvent(
      Buffer.from(
        JSON.stringify({
          event: 'invoice.update',
          data: {
            paid: true,
            amount: 3000,
            period_end: '2026-03-01T00:00:00.000Z',
            subscription: { subscription_code: 'SUB_123' },
            transaction: { reference: 'PSK-RENEWAL-1' },
            customer: { email: 'jane@example.com' },
          },
        }),
      ),
    );

    expect(event).toMatchObject({
      providerSubscriptionId: 'SUB_123',
      status: 'active',
      amount: 30,
      providerChargeId: 'PSK-RENEWAL-1',
      customerEmail: 'jane@example.com',
    });
    expect(event?.currentPeriodEnd).toEqual(
      new Date('2026-03-01T00:00:00.000Z'),
    );
  });

  it('disables Paystack subscriptions with the stored email token', async () => {
    mockedAxiosPost.mockResolvedValueOnce({ data: { status: true } });

    await provider.cancelSubscription({
      providerSubscriptionId: 'SUB_123',
      providerEmailToken: 'email-token',
    } as PaidSubscription);

    expect(mockedAxiosPost).toHaveBeenCalledWith(
      'https://api.paystack.co/subscription/disable',
      { code: 'SUB_123', token: 'email-token' },
      { headers: { Authorization: 'Bearer sk_test_paystack' } },
    );
  });

  it('does not call Paystack disable for pending transaction references', async () => {
    await provider.cancelSubscription({
      providerSubscriptionId: 'MIV-SUB-ABC12345',
      providerEmailToken: null,
    } as PaidSubscription);

    expect(mockedAxiosPost).not.toHaveBeenCalled();
  });
});
