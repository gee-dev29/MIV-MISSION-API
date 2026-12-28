import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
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
  ValidateNested,
} from 'class-validator';
import { MissionFieldNeedType } from '../entities/mission-field-need.entity';

export class CreateNeedBatchItemDto {
  @ApiProperty({
    enum: MissionFieldNeedType,
    example: MissionFieldNeedType.WATER,
  })
  @IsEnum(MissionFieldNeedType)
  type!: MissionFieldNeedType;

  @ApiProperty({ example: 'Provide a clean water well for the community' })
  @IsString()
  description!: string;

  @ApiProperty({
    example: 4500,
    minimum: 0,
    description: 'Estimated cost of fulfilling this need.',
  })
  @IsNumber()
  @Type(() => Number)
  @Min(0)
  cost!: number;

  @ApiPropertyOptional({
    example: 5000,
    minimum: 0,
    description:
      'Fundraising goal for this need. Defaults to the cost when omitted.',
  })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @Min(0)
  targetAmount?: number;

  @ApiPropertyOptional({ example: 2, minimum: 1, maximum: 5 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  priority?: number;

  @ApiProperty({
    type: [String],
    minItems: 1,
    example: ['https://example.com/need-photo.jpg'],
    description: 'At least one image or video URL showing the need.',
  })
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  @MaxLength(2048, { each: true })
  attachmentUrls!: string[];
}

export class CreateNeedBatchDto {
  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid',
    description:
      'The mission field currently assigned to the authenticated missionary.',
  })
  @IsUUID()
  missionFieldId!: string;

  @ApiProperty({
    type: [CreateNeedBatchItemDto],
    minItems: 1,
    maxItems: 20,
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => CreateNeedBatchItemDto)
  needs!: CreateNeedBatchItemDto[];
}
