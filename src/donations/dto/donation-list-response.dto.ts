import { ApiProperty } from '@nestjs/swagger';
import { DonationResponseDto } from './donation-response.dto';

export class DonationListResponseDto {
  @ApiProperty({ type: [DonationResponseDto] })
  data!: DonationResponseDto[];

  @ApiProperty({ example: 42 })
  total!: number;

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 20 })
  limit!: number;
}
