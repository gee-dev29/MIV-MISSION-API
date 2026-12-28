import { ApiProperty } from '@nestjs/swagger';
import { MissionFieldNeedResponseDto } from './mission-field-need-response.dto';

export class CreateNeedBatchResponseDto {
  @ApiProperty({ type: [MissionFieldNeedResponseDto] })
  needs!: MissionFieldNeedResponseDto[];

  @ApiProperty({
    type: String,
    example: '13500.00',
    description:
      'Sum of all need costs in the batch; decimal serialized as a string',
  })
  totalCost!: string;
}
