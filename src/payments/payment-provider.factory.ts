import { Injectable } from '@nestjs/common';
import { PaymentProviderName } from '../common/enums/donation-status.enum';
import { PaymentProvider } from './interfaces/payment-provider.interface';
import { StripeProvider } from './providers/stripe.provider';
import { PaystackProvider } from './providers/paystack.provider';

@Injectable()
export class PaymentProviderFactory {
  constructor(
    private readonly stripeProvider: StripeProvider,
    private readonly paystackProvider: PaystackProvider,
  ) {}

  getProvider(name: PaymentProviderName): PaymentProvider {
    switch (name) {
      case PaymentProviderName.STRIPE:
        return this.stripeProvider;
      case PaymentProviderName.PAYSTACK:
        return this.paystackProvider;
      default:
        throw new Error('Unsupported payment provider');
    }
  }
}
