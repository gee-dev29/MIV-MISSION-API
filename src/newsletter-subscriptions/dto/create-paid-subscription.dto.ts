import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEmail,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Min,
} from 'class-validator';
import { PaymentProviderName } from '../../common/enums/donation-status.enum';
import { SubscriptionBillingInterval } from '../entities/paid-subscription.entity';

export class CreatePaidSubscriptionDto {
  @ApiProperty({ example: 'Jane Doe' })
  @IsString()
  donorName!: string;

  @ApiProperty({ example: 'jane.doe@example.com' })
  @IsEmail()
  donorEmail!: string;

  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid',
  })
  @IsUUID()
  missionFieldId!: string;

  @ApiProperty({ example: 20, minimum: 1 })
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  amount!: number;

  @ApiProperty({ example: 'USD', minLength: 3, maxLength: 3 })
  @IsString()
  @Length(3, 3)
  currency!: string;

  @ApiProperty({
    enum: SubscriptionBillingInterval,
    example: SubscriptionBillingInterval.MONTHLY,
  })
  @IsEnum(SubscriptionBillingInterval)
  interval!: SubscriptionBillingInterval;

  @ApiProperty({
    enum: PaymentProviderName,
    example: PaymentProviderName.STRIPE,
  })
  @IsEnum(PaymentProviderName)
  provider!: PaymentProviderName;

  @ApiPropertyOptional({
    example: '123e4567-e89b-12d3-a456-426614174001',
    format: 'uuid',
    description: 'Optional need within the mission field to fund.',
  })
  @IsOptional()
  @IsUUID()
  missionFieldNeedId?: string;
}
