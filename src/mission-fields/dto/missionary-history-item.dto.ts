import { ApiProperty } from '@nestjs/swagger';

export class MissionaryHistoryItemDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ type: String, nullable: true, format: 'uuid' })
  missionaryId!: string | null;

  @ApiProperty({ example: 'Jane Doe' })
  missionaryName!: string;

  @ApiProperty({ type: String, nullable: true, format: 'date' })
  startedAt!: Date | null;

  @ApiProperty({ type: String, nullable: true, format: 'date' })
  endedAt!: Date | null;

  @ApiProperty({ example: true })
  isCurrent!: boolean;
}
