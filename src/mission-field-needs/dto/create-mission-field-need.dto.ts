import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { MissionFieldNeedType } from '../entities/mission-field-need.entity';

export class CreateMissionFieldNeedDto {
  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid',
    description:
      'The mission field currently assigned to the authenticated missionary.',
  })
  @IsUUID()
  missionFieldId!: string;

  @ApiProperty({
    enum: MissionFieldNeedType,
    example: MissionFieldNeedType.WATER,
  })
  @IsEnum(MissionFieldNeedType)
  type!: MissionFieldNeedType;

  @ApiProperty({ example: 'Provide a clean water well for the community' })
  @IsString()
  description!: string;

  @ApiProperty({ example: 5000, minimum: 0 })
  @IsNumber()
  @Type(() => Number)
  @Min(0)
  targetAmount!: number;

  @ApiPropertyOptional({
    example: 4500,
    minimum: 0,
    description: 'Estimated cost of fulfilling this need.',
  })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @Min(0)
  cost?: number;

  @ApiPropertyOptional({ example: 2, minimum: 1, maximum: 5 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  priority?: number;

  @ApiPropertyOptional({
    type: [String],
    example: ['https://example.com/need-photo.jpg'],
    description:
      'Optional URLs of images, videos, or supporting attachments for the need.',
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @MaxLength(2048, { each: true })
  attachmentUrls?: string[];
}
