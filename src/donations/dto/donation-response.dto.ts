import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  DonationStatus,
  PaymentProviderName,
} from '../../common/enums/donation-status.enum';
import { MissionFieldResponseDto } from '../../mission-fields/dto/mission-field-response.dto';
import { MissionFieldNeedResponseDto } from '../../mission-field-needs/dto/mission-field-need-response.dto';

export class DonationResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'MIV-1A2B3C4D' })
  reference!: string;

  @ApiProperty({ example: 'Jane Doe' })
  donorName!: string;

  @ApiProperty({ example: 'jane@example.com' })
  donorEmail!: string;

  @ApiProperty({
    type: String,
    example: '50.00',
    description: 'Decimal amount serialized as a string',
  })
  amount!: string;

  @ApiProperty({ example: 'USD' })
  currency!: string;

  @ApiPropertyOptional({ type: MissionFieldResponseDto })
  missionField?: MissionFieldResponseDto;

  @ApiPropertyOptional({ type: MissionFieldNeedResponseDto })
  missionFieldNeed?: MissionFieldNeedResponseDto | null;

  @ApiProperty({
    enum: PaymentProviderName,
    example: PaymentProviderName.STRIPE,
  })
  provider!: PaymentProviderName;

  @ApiProperty({ type: String, nullable: true })
  providerReference!: string | null;

  @ApiProperty({ enum: DonationStatus, example: DonationStatus.PENDING })
  status!: DonationStatus;

  @ApiProperty({ format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ format: 'date-time' })
  updatedAt!: Date;
}
