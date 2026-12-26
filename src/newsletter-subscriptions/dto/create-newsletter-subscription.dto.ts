import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsIn, IsUUID, MaxLength } from 'class-validator';

export class CreateNewsletterSubscriptionDto {
  @ApiProperty({ example: 'jane.doe@example.com', maxLength: 254 })
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid',
  })
  @IsUUID()
  missionFieldId!: string;

  @ApiProperty({
    enum: [true],
    description: 'Must be true to record explicit newsletter consent.',
  })
  @IsIn([true])
  consent!: boolean;
}
