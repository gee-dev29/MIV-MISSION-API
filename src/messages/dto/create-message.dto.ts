import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsOptional,
  IsString,
  Length,
  MaxLength,
} from 'class-validator';

export class CreateMessageDto {
  @ApiProperty({ example: 'Jane Doe' })
  @IsString()
  @MaxLength(120)
  fullName!: string;

  @ApiProperty({ example: 'jane.doe@example.com' })
  @IsEmail()
  email!: string;

  @ApiPropertyOptional({ example: '+234 801 234 5678' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  phoneNumber?: string;

  @ApiProperty({ example: 'Question about supporting a mission field' })
  @IsString()
  @MaxLength(200)
  subject!: string;

  @ApiProperty({ example: 'I would like to know how I can support...' })
  @IsString()
  @Length(10, 5000)
  message!: string;
}
