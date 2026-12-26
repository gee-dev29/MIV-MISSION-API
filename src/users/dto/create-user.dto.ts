import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayNotEmpty,
  IsArray,
  IsEmail,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateUserDto {
  @ApiProperty({ example: 'jane.doe@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({
    example: 'StrongPass123!',
    minLength: 8,
    format: 'password',
  })
  @IsString()
  @MinLength(8)
  password!: string;

  @ApiProperty({ example: 'Jane Doe' })
  @IsString()
  name!: string;

  @ApiPropertyOptional({
    type: String,
    example: 'https://example.com/profile.jpg',
    format: 'url',
    nullable: true,
    description: 'Optional profile photo URL for the user.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(2048)
  photoUrl?: string | null;

  @ApiProperty({
    type: [String],
    example: ['Mission field manager'],
    description: 'Role names returned by GET /roles.',
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  roleNames!: string[];

  @ApiPropertyOptional({
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid',
    description: 'Link this account to an existing missionary profile.',
  })
  @IsOptional()
  @IsUUID()
  missionaryId?: string | null;

  @ApiPropertyOptional({
    example: '123e4567-e89b-12d3-a456-426614174001',
    format: 'uuid',
    description: 'Link this account to an existing family member profile.',
  })
  @IsOptional()
  @IsUUID()
  familyMemberId?: string | null;
}
