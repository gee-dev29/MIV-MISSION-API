import { ApiProperty } from '@nestjs/swagger';
import { NewsletterSubscriptionItemDto } from './newsletter-subscription-item.dto';

export class NewsletterSubscriptionListResponseDto {
  @ApiProperty({ type: [NewsletterSubscriptionItemDto] })
  data!: NewsletterSubscriptionItemDto[];

  @ApiProperty({ example: 42 })
  total!: number;

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 20 })
  limit!: number;
}
