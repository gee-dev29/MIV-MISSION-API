import { ApiProperty } from '@nestjs/swagger';
import { VerificationStatus } from '../../common/enums/verification-status.enum';
import {
  MissionFieldNeedStatus,
  MissionFieldNeedType,
} from '../../mission-field-needs/entities/mission-field-need.entity';
import { SubscriptionBreakdownDto } from './subscription-breakdown.dto';

export class NeedSummaryDto {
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

  @ApiProperty({ example: 24 })
  donationCount!: number;

  @ApiProperty({ type: SubscriptionBreakdownDto })
  subscriptions!: SubscriptionBreakdownDto;
}

export class MissionFieldSummaryResponseDto {
  @ApiProperty({ format: 'uuid' })
  missionFieldId!: string;

  @ApiProperty({ example: 'Lagos' })
  missionFieldName!: string;

  @ApiProperty({ example: 12500.5 })
  totalRaised!: number;

  @ApiProperty({ example: 87 })
  donationCount!: number;

  @ApiProperty({ type: [NeedSummaryDto] })
  needs!: NeedSummaryDto[];

  @ApiProperty({ type: SubscriptionBreakdownDto })
  subscriptions!: SubscriptionBreakdownDto;
}
