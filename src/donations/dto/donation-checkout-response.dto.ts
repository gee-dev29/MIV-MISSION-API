import { ApiProperty } from '@nestjs/swagger';
import { DonationStatus } from '../../common/enums/donation-status.enum';

export class DonationCheckoutResponseDto {
  @ApiProperty({ example: 'MIV-1A2B3C4D' })
  reference!: string;

  @ApiProperty({
    example: 'https://checkout.stripe.com/c/pay/cs_test_...',
    format: 'url',
  })
  checkoutUrl!: string;

  @ApiProperty({ enum: DonationStatus, example: DonationStatus.PENDING })
  status!: DonationStatus;
}
