import { ApiProperty } from '@nestjs/swagger';

export class NewsletterSubscriptionItemDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'jane@example.com' })
  email!: string;

  @ApiProperty({ format: 'date-time' })
  consentedAt!: Date;

  @ApiProperty({ format: 'date-time' })
  createdAt!: Date;
}
