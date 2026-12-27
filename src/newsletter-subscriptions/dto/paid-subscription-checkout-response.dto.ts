import { ApiProperty } from '@nestjs/swagger';
import { SubscriptionStatus } from '../../common/enums/donation-status.enum';

export class PaidSubscriptionCheckoutResponseDto {
  @ApiProperty({ example: 'MIV-SUB-1A2B3C4D' })
  reference!: string;

  @ApiProperty({
    example: 'https://checkout.stripe.com/c/pay/cs_test_...',
    format: 'url',
  })
  checkoutUrl!: string;

  @ApiProperty({
    enum: SubscriptionStatus,
    example: SubscriptionStatus.PENDING,
  })
  status!: SubscriptionStatus;
}
