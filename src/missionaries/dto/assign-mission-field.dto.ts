import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsUUID } from 'class-validator';

export class AssignMissionFieldDto {
  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid',
  })
  @IsUUID()
  missionFieldId!: string;

  @ApiPropertyOptional({ example: '2025-01-15', format: 'date' })
  @IsOptional()
  @IsDateString()
  assignedAt?: string;
}
