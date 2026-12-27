import { ApiProperty } from '@nestjs/swagger';
import { MissionFieldResponseDto } from './mission-field-response.dto';

export class MissionFieldListResponseDto {
  @ApiProperty({ type: [MissionFieldResponseDto] })
  data!: MissionFieldResponseDto[];

  @ApiProperty({ example: 42 })
  total!: number;

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 20 })
  limit!: number;
}
