import { ApiProperty } from '@nestjs/swagger';

export class UnsubscribeResponseDto {
  @ApiProperty({ example: true })
  unsubscribed!: boolean;
}
