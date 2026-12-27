import { ApiProperty } from '@nestjs/swagger';

export class PaidSubscriptionCancelResponseDto {
  @ApiProperty({ example: true })
  cancelled!: boolean;
}
