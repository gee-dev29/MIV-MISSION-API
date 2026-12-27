import { ApiProperty } from '@nestjs/swagger';

export class MissionFieldNewsletterResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  missionFieldId!: string;

  @ApiProperty({ type: String, nullable: true, format: 'uuid' })
  missionaryId!: string | null;

  @ApiProperty({ example: 'Harvest Thanksgiving' })
  title!: string;

  @ApiProperty({ type: String, nullable: true, format: 'url' })
  coverImageUrl!: string | null;

  @ApiProperty({ example: 120 })
  recipientCount!: number;

  @ApiProperty({ example: 118 })
  sentCount!: number;

  @ApiProperty({ example: 2 })
  failedCount!: number;

  @ApiProperty({ type: String, nullable: true, format: 'date-time' })
  sentAt!: Date | null;
}
