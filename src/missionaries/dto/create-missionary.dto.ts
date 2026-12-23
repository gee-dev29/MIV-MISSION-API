import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { MissionaryStatus } from '../entities/missionary.entity';

export class CreateMissionaryDto {
  @ApiProperty({ example: 'John Doe' })
  @IsString()
  fullName!: string;

  @ApiPropertyOptional({
    example: 'Serving communities across the northern region.',
  })
  @IsOptional()
  @IsString()
  bio?: string;

  @ApiPropertyOptional({
    example: 'https://example.com/missionary.jpg',
    format: 'url',
  })
  @IsOptional()
  @IsString()
  photoUrl?: string;

  @ApiPropertyOptional({ example: 'john.doe@example.org' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: '+233201234567' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({
    enum: MissionaryStatus,
    example: MissionaryStatus.ACTIVE,
  })
  @IsOptional()
  @IsEnum(MissionaryStatus)
  status?: MissionaryStatus;

  @ApiPropertyOptional({ example: '2025-01-15', format: 'date' })
  @IsOptional()
  @IsDateString()
  assignedAt?: string;

  @ApiPropertyOptional({
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid',
    nullable: true,
  })
  @IsOptional()
  @IsUUID()
  missionFieldId?: string | null;
}
