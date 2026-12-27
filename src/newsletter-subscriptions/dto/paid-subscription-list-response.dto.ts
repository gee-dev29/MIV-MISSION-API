import { ApiProperty } from '@nestjs/swagger';
import { PaidSubscriptionResponseDto } from './paid-subscription-response.dto';

export class PaidSubscriptionListResponseDto {
  @ApiProperty({ type: [PaidSubscriptionResponseDto] })
  data!: PaidSubscriptionResponseDto[];

  @ApiProperty({ example: 42 })
  total!: number;

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 20 })
  limit!: number;
}
