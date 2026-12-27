import { ApiProperty } from '@nestjs/swagger';
import { MissionaryResponseDto } from './missionary-response.dto';

export class MissionaryListResponseDto {
  @ApiProperty({ type: [MissionaryResponseDto] })
  data!: MissionaryResponseDto[];

  @ApiProperty({ example: 42 })
  total!: number;

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 20 })
  limit!: number;
}
