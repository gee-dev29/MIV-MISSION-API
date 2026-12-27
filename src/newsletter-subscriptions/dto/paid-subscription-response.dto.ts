import { ApiProperty } from '@nestjs/swagger';
import {
  PaymentProviderName,
  SubscriptionStatus,
} from '../../common/enums/donation-status.enum';
import { SubscriptionBillingInterval } from '../entities/paid-subscription.entity';

export class PaidSubscriptionResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'MIV-SUB-1A2B3C4D' })
  reference!: string;

  @ApiProperty({ example: 'Jane Doe' })
  donorName!: string;

  @ApiProperty({ example: 'jane@example.com' })
  donorEmail!: string;

  @ApiProperty({
    enum: PaymentProviderName,
    example: PaymentProviderName.STRIPE,
  })
  provider!: PaymentProviderName;

  @ApiProperty({ type: String, nullable: true })
  providerSubscriptionId!: string | null;

  @ApiProperty({ type: String, nullable: true })
  providerCustomerId!: string | null;

  @ApiProperty({
    type: String,
    example: '30.00',
    description: 'Decimal amount serialized as a string',
  })
  amount!: string;

  @ApiProperty({ example: 'USD' })
  currency!: string;

  @ApiProperty({
    enum: SubscriptionBillingInterval,
    example: SubscriptionBillingInterval.MONTHLY,
  })
  interval!: SubscriptionBillingInterval;

  @ApiProperty({ format: 'uuid' })
  missionFieldId!: string;

  @ApiProperty({ type: String, nullable: true, format: 'uuid' })
  missionFieldNeedId!: string | null;

  @ApiProperty({ enum: SubscriptionStatus, example: SubscriptionStatus.ACTIVE })
  status!: SubscriptionStatus;

  @ApiProperty({ type: String, nullable: true, format: 'date-time' })
  currentPeriodStart!: Date | null;

  @ApiProperty({ type: String, nullable: true, format: 'date-time' })
  currentPeriodEnd!: Date | null;

  @ApiProperty({ type: String, nullable: true, format: 'date-time' })
  cancelledAt!: Date | null;

  @ApiProperty({ format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ format: 'date-time' })
  updatedAt!: Date;
}
