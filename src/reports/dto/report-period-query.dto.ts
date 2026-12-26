import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsISO8601, IsOptional } from 'class-validator';

export class ReportPeriodQueryDto {
  @ApiPropertyOptional({ example: '2025-01-01', format: 'date' })
  @IsOptional()
  @IsISO8601()
  from?: string;

  @ApiPropertyOptional({ example: '2025-12-31', format: 'date' })
  @IsOptional()
  @IsISO8601()
  to?: string;
}
