import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class MissionarySignupDto {
  @ApiProperty({ example: 'Jane Doe', maxLength: 120 })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  @Matches(/\S/)
  fullName!: string;

  @ApiProperty({ example: 'jane.doe@example.com', maxLength: 254 })
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiPropertyOptional({
    example: 'StrongPass123!',
    minLength: 8,
    format: 'password',
    description:
      'Initial password for the missionary account. A temporary password is generated and emailed when omitted.',
  })
  @IsOptional()
  @IsString()
  @MinLength(8)
  password?: string;

  @ApiPropertyOptional({ example: '+233201234567', maxLength: 32 })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  phone?: string;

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
  @MaxLength(2048)
  photoUrl?: string;
}
