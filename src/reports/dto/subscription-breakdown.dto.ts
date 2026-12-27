import { ApiProperty } from '@nestjs/swagger';
import { SubscriptionStatus } from '../../common/enums/donation-status.enum';

export class SubscriptionStatusCountsDto {
  @ApiProperty({ example: 0 })
  [SubscriptionStatus.PENDING]!: number;

  @ApiProperty({ example: 12 })
  [SubscriptionStatus.ACTIVE]!: number;

  @ApiProperty({ example: 1 })
  [SubscriptionStatus.PAST_DUE]!: number;

  @ApiProperty({ example: 3 })
  [SubscriptionStatus.CANCELLED]!: number;
}

export class SubscriptionBreakdownDto {
  @ApiProperty({ example: 16, description: 'Total subscriptions in scope' })
  total!: number;

  @ApiProperty({ type: SubscriptionStatusCountsDto })
  byStatus!: SubscriptionStatusCountsDto;

  @ApiProperty({ example: 12 })
  activeCount!: number;

  @ApiProperty({ example: 1 })
  pastDueCount!: number;

  @ApiProperty({
    example: 1450.5,
    description: 'Sum of active subscriptions normalized to a monthly amount',
  })
  monthlyRecurringAmount!: number;
}

export class SubscriptionByMissionFieldDto {
  @ApiProperty({ format: 'uuid' })
  missionFieldId!: string;

  @ApiProperty({ example: 'Lagos' })
  name!: string;

  @ApiProperty({ example: 8 })
  activeCount!: number;

  @ApiProperty({ example: 900.0 })
  monthlyRecurringAmount!: number;
}

export class SubscriptionByNeedDto {
  @ApiProperty({ format: 'uuid' })
  missionFieldNeedId!: string;

  @ApiProperty({ format: 'uuid' })
  missionFieldId!: string;

  @ApiProperty({ example: 'Clean water borehole' })
  description!: string;

  @ApiProperty({ example: 5 })
  activeCount!: number;

  @ApiProperty({ example: 600.0 })
  monthlyRecurringAmount!: number;
}
