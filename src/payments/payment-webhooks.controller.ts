import {
  BadRequestException,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
} from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { PaymentProviderFactory } from './payment-provider.factory';
import { PaymentProviderName } from '../common/enums/donation-status.enum';
import { DonationsService } from '../donations/donations.service';
import { PaidSubscriptionsService } from '../newsletter-subscriptions/paid-subscriptions.service';

@ApiTags('payment-webhooks')
@Controller('payments/webhooks')
export class PaymentWebhooksController {
  constructor(
    private readonly providerFactory: PaymentProviderFactory,
    private readonly donationsService: DonationsService,
    private readonly paidSubscriptionsService: PaidSubscriptionsService,
  ) {}

  @Post('stripe')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Receive Stripe payment events',
    description:
      'Configure this endpoint in Stripe with checkout.session.completed, checkout.session.expired, checkout.session.async_payment_succeeded, and checkout.session.async_payment_failed events.',
  })
  @ApiBody({ schema: { type: 'object', additionalProperties: true } })
  @ApiOkResponse({
    description: 'Webhook event accepted',
    schema: {
      type: 'object',
      properties: { received: { type: 'boolean', example: true } },
    },
  })
  async handleStripe(@Req() req: RawBodyRequest<Request>) {
    return this.handle(PaymentProviderName.STRIPE, req);
  }

  @Post('paystack')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Receive Paystack payment events',
    description:
      'Configure this endpoint in Paystack for charge.success events.',
  })
  @ApiBody({ schema: { type: 'object', additionalProperties: true } })
  @ApiOkResponse({
    description: 'Webhook event accepted',
    schema: {
      type: 'object',
      properties: { received: { type: 'boolean', example: true } },
    },
  })
  async handlePaystack(@Req() req: RawBodyRequest<Request>) {
    return this.handle(PaymentProviderName.PAYSTACK, req);
  }

  private async handle(
    providerName: PaymentProviderName,
    req: RawBodyRequest<Request>,
  ) {
    const rawBody = req.rawBody;
    if (!rawBody) throw new BadRequestException('Missing raw request body');

    const headers = req.headers as Record<string, string>;
    const provider = this.providerFactory.getProvider(providerName);

    if (!provider.verifyWebhookSignature(rawBody, headers)) {
      throw new BadRequestException('Invalid webhook signature');
    }

    const event = provider.parseWebhookEvent(rawBody, headers);
    await this.donationsService.handlePaymentEvent(providerName, event);

    const subscriptionEvent = provider.parseSubscriptionEvent?.(
      rawBody,
      headers,
    );
    if (subscriptionEvent) {
      await this.paidSubscriptionsService.handleSubscriptionEvent(
        providerName,
        subscriptionEvent,
      );
    }

    return { received: true };
  }
}
