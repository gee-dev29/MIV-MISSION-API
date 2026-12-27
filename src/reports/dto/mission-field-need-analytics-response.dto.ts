import { ApiProperty } from '@nestjs/swagger';
import { VerificationStatus } from '../../common/enums/verification-status.enum';
import {
  MissionFieldNeedStatus,
  MissionFieldNeedType,
} from '../../mission-field-needs/entities/mission-field-need.entity';
import { SubscriptionBreakdownDto } from './subscription-breakdown.dto';
import { MonthlyTotalDto } from './mission-field-trends-response.dto';

export class MissionFieldNeedInfoDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Clean water borehole' })
  description!: string;

  @ApiProperty({
    enum: MissionFieldNeedType,
    example: MissionFieldNeedType.WATER,
  })
  type!: MissionFieldNeedType;

  @ApiProperty({ example: 50000 })
  targetAmount!: number;

  @ApiProperty({ example: 12500 })
  amountRaised!: number;

  @ApiProperty({
    enum: MissionFieldNeedStatus,
    example: MissionFieldNeedStatus.OPEN,
  })
  status!: MissionFieldNeedStatus;

  @ApiProperty({
    enum: VerificationStatus,
    example: VerificationStatus.VERIFIED,
  })
  verificationStatus!: VerificationStatus;
}

export class MissionFieldNeedAnalyticsResponseDto {
  @ApiProperty({ format: 'uuid' })
  missionFieldId!: string;

  @ApiProperty({ format: 'uuid' })
  missionFieldNeedId!: string;

  @ApiProperty({ type: MissionFieldNeedInfoDto })
  need!: MissionFieldNeedInfoDto;

  @ApiProperty({ example: 8000.0 })
  totalRaised!: number;

  @ApiProperty({ example: 42 })
  donationCount!: number;

  @ApiProperty({ type: [MonthlyTotalDto] })
  series!: MonthlyTotalDto[];

  @ApiProperty({ type: SubscriptionBreakdownDto })
  subscriptions!: SubscriptionBreakdownDto;
}
