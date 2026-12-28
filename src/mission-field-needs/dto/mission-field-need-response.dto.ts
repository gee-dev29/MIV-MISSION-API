import { ApiProperty } from '@nestjs/swagger';
import { VerificationStatus } from '../../common/enums/verification-status.enum';
import {
  MissionFieldNeedStatus,
  MissionFieldNeedType,
} from '../entities/mission-field-need.entity';

export class MissionFieldNeedResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid', description: 'Parent mission field id' })
  missionFieldId!: string;

  @ApiProperty({
    enum: MissionFieldNeedType,
    example: MissionFieldNeedType.WATER,
  })
  type!: MissionFieldNeedType;

  @ApiProperty({ example: 'Clean water borehole' })
  description!: string;

  @ApiProperty({
    type: String,
    example: '50000.00',
    description: 'Decimal amount serialized as a string',
  })
  targetAmount!: string;

  @ApiProperty({ type: String, example: '12500.00' })
  amountRaised!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '4500.00',
    description: 'Estimated cost of the need; decimal serialized as a string',
  })
  cost!: string | null;

  @ApiProperty({ example: 3 })
  priority!: number;

  @ApiProperty({ type: [String], nullable: true })
  attachmentUrls!: string[] | null;

  @ApiProperty({
    enum: MissionFieldNeedStatus,
    example: MissionFieldNeedStatus.OPEN,
  })
  status!: MissionFieldNeedStatus;

  @ApiProperty({
    enum: VerificationStatus,
    example: VerificationStatus.PENDING,
  })
  verificationStatus!: VerificationStatus;

  @ApiProperty({ type: String, nullable: true })
  verificationNote!: string | null;

  @ApiProperty({ format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ format: 'date-time' })
  updatedAt!: Date;
}
