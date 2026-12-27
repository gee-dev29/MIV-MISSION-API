import { ApiProperty } from '@nestjs/swagger';
import { VerificationStatus } from '../../common/enums/verification-status.enum';
import { MissionFieldStatus } from '../entities/mission-field.entity';

export class MissionFieldResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Lagos' })
  name!: string;

  @ApiProperty({ example: 'Nigeria' })
  country!: string;

  @ApiProperty({ type: String, nullable: true, example: 'Lagos State' })
  region!: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'Ikeja' })
  city!: string | null;

  @ApiProperty({ type: Number, nullable: true, example: 15000000 })
  population!: number | null;

  @ApiProperty({ type: String, nullable: true, example: 'Baptist' })
  denomination!: string | null;

  @ApiProperty({ type: String, nullable: true, format: 'date' })
  foundedAt!: Date | null;

  @ApiProperty({ enum: MissionFieldStatus, example: MissionFieldStatus.ACTIVE })
  status!: MissionFieldStatus;

  @ApiProperty({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty({ type: [String], nullable: true })
  photoUrls!: string[] | null;

  @ApiProperty({
    enum: VerificationStatus,
    example: VerificationStatus.VERIFIED,
  })
  verificationStatus!: VerificationStatus;

  @ApiProperty({ type: String, nullable: true })
  verificationNote!: string | null;

  @ApiProperty({ type: String, nullable: true, format: 'email' })
  contactEmail!: string | null;

  @ApiProperty({ format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ format: 'date-time' })
  updatedAt!: Date;
}
