import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateMissionFieldNewsletterDto {
  @ApiProperty({ example: 'A new community center for Hope Community Mission' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title!: string;

  @ApiProperty({
    example:
      'We are grateful to share an update from the mission field. This month, our community outreach...',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50000)
  content!: string;

  @ApiPropertyOptional({
    example: 'https://example.com/newsletter-cover.jpg',
    format: 'url',
    description: 'Optional cover image URL for the newsletter.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(2048)
  coverImageUrl?: string;
}
