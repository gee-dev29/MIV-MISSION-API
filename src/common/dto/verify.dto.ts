import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { VerificationStatus } from '../enums/verification-status.enum';

export class VerifyDto {
  @ApiProperty({
    enum: [VerificationStatus.VERIFIED, VerificationStatus.REJECTED],
    example: VerificationStatus.VERIFIED,
  })
  @IsEnum(VerificationStatus)
  status!: VerificationStatus.VERIFIED | VerificationStatus.REJECTED;

  @ApiPropertyOptional({ example: 'Supporting documents reviewed' })
  @IsOptional()
  @IsString()
  note?: string;
}
