import { ApiProperty } from '@nestjs/swagger';
import {
  SubscriptionBreakdownDto,
  SubscriptionByMissionFieldDto,
  SubscriptionByNeedDto,
} from './subscription-breakdown.dto';

export class MissionFieldTotalDto {
  @ApiProperty({ format: 'uuid' })
  missionFieldId!: string;

  @ApiProperty({ example: 'Lagos' })
  name!: string;

  @ApiProperty({ example: 12500.5 })
  total!: number;
}

export class MissionFieldNeedTotalDto {
  @ApiProperty({ format: 'uuid' })
  missionFieldNeedId!: string;

  @ApiProperty({ example: 'Clean water borehole' })
  description!: string;

  @ApiProperty({ example: 8000.0 })
  total!: number;
}

export class OverviewSubscriptionsDto extends SubscriptionBreakdownDto {
  @ApiProperty({ type: [SubscriptionByMissionFieldDto] })
  byMissionField!: SubscriptionByMissionFieldDto[];

  @ApiProperty({ type: [SubscriptionByNeedDto] })
  byMissionFieldNeed!: SubscriptionByNeedDto[];
}

export class ReportsOverviewResponseDto {
  @ApiProperty({ example: 45230.75, description: 'Total successful donations' })
  totalRaised!: number;

  @ApiProperty({ example: 312 })
  donationCount!: number;

  @ApiProperty({ type: [MissionFieldTotalDto] })
  topMissionFields!: MissionFieldTotalDto[];

  @ApiProperty({
    example: { Nigeria: 30000, Ghana: 15000 },
    description: 'Total raised grouped by mission field country',
  })
  byCountry!: Record<string, number>;

  @ApiProperty({ type: [MissionFieldNeedTotalDto] })
  topMissionFieldNeeds!: MissionFieldNeedTotalDto[];

  @ApiProperty({ type: OverviewSubscriptionsDto })
  subscriptions!: OverviewSubscriptionsDto;
}
