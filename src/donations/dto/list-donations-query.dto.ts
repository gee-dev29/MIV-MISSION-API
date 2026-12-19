import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsISO8601, IsOptional, IsUUID } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { DonationStatus } from '../../common/enums/donation-status.enum';

export class ListDonationsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID()
  missionFieldId?: string;

  @ApiPropertyOptional({
    enum: DonationStatus,
    example: DonationStatus.SUCCESSFUL,
  })
  @IsOptional()
  @IsEnum(DonationStatus)
  status?: DonationStatus;

  @ApiPropertyOptional({ example: '2025-01-01', format: 'date' })
  @IsOptional()
  @IsISO8601()
  from?: string;

  @ApiPropertyOptional({ example: '2025-12-31', format: 'date' })
  @IsOptional()
  @IsISO8601()
  to?: string;
}
