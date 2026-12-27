import { ApiProperty } from '@nestjs/swagger';

export class SubscribeResponseDto {
  @ApiProperty({ format: 'uuid' })
  subscriptionId!: string;

  @ApiProperty({ example: 'jane@example.com' })
  email!: string;

  @ApiProperty({ format: 'uuid' })
  missionFieldId!: string;

  @ApiProperty({ example: true })
  subscribed!: boolean;
}
