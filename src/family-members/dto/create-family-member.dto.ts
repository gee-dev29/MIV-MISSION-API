import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { FamilyRelationship } from '../entities/family-member.entity';

export class CreateFamilyMemberDto {
  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid',
  })
  @IsUUID()
  missionaryId!: string;

  @ApiProperty({ example: 'Mary Doe' })
  @IsString()
  fullName!: string;

  @ApiProperty({ enum: FamilyRelationship, example: FamilyRelationship.SPOUSE })
  @IsEnum(FamilyRelationship)
  relationship!: FamilyRelationship;

  @ApiPropertyOptional({ example: '1990-06-15', format: 'date' })
  @IsOptional()
  @IsDateString()
  dateOfBirth?: string;

  @ApiPropertyOptional({
    example: 'https://example.com/family-member.jpg',
    format: 'url',
  })
  @IsOptional()
  @IsString()
  photoUrl?: string;
}
