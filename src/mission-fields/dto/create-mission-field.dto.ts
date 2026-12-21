import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsDateString,
  IsEmail,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { MissionFieldStatus } from '../entities/mission-field.entity';

export class CreateMissionFieldDto {
  @ApiProperty({ example: 'Hope Community Mission' })
  @IsString()
  name!: string;

  @ApiProperty({ example: 'Ghana' })
  @IsString()
  country!: string;

  @ApiPropertyOptional({ example: 'Northern Region' })
  @IsOptional()
  @IsString()
  region?: string;

  @ApiPropertyOptional({ example: 'Tamale' })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({ example: 25000, minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  population?: number;

  @ApiPropertyOptional({ example: 'The Redemption Faith Church' })
  @IsOptional()
  @IsString()
  denomination?: string;

  @ApiPropertyOptional({ example: '2020-03-15', format: 'date' })
  @IsOptional()
  @IsDateString()
  foundedAt?: string;

  @ApiPropertyOptional({
    enum: MissionFieldStatus,
    example: MissionFieldStatus.ACTIVE,
  })
  @IsOptional()
  @IsEnum(MissionFieldStatus)
  status?: MissionFieldStatus;

  @ApiPropertyOptional({
    example: 'A growing community with limited access to clean water.',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    type: [String],
    example: ['https://example.com/mission-field.jpg'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  photoUrls?: string[];

  @ApiPropertyOptional({ example: 'contact@example.org' })
  @IsOptional()
  @IsEmail()
  contactEmail?: string;
}
