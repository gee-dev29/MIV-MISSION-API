import { ApiProperty } from '@nestjs/swagger';

export class MonthlyTotalDto {
  @ApiProperty({ example: '2026-01', description: 'Year-month bucket' })
  month!: string;

  @ApiProperty({ example: 1200.5 })
  total!: number;
}

export class MissionFieldTrendsResponseDto {
  @ApiProperty({ format: 'uuid' })
  missionFieldId!: string;

  @ApiProperty({ type: [MonthlyTotalDto] })
  series!: MonthlyTotalDto[];
}
