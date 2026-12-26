import { forwardRef, Module } from '@nestjs/common';
import { StripeProvider } from './providers/stripe.provider';
import { PaystackProvider } from './providers/paystack.provider';
import { PaymentProviderFactory } from './payment-provider.factory';
import { PaymentWebhooksController } from './payment-webhooks.controller';
import { DonationsModule } from '../donations/donations.module';
import { NewsletterSubscriptionsModule } from '../newsletter-subscriptions/newsletter-subscriptions.module';

@Module({
  imports: [
    forwardRef(() => DonationsModule),
    forwardRef(() => NewsletterSubscriptionsModule),
  ],
  providers: [StripeProvider, PaystackProvider, PaymentProviderFactory],
  controllers: [PaymentWebhooksController],
  exports: [PaymentProviderFactory],
})
export class PaymentsModule {}
