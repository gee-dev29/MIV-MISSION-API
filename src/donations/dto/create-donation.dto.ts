import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Min,
} from 'class-validator';
import { PaymentProviderName } from '../../common/enums/donation-status.enum';

export class CreateDonationDto {
  @ApiProperty({ example: 'Jane Doe' })
  @IsString()
  donorName!: string;

  @ApiProperty({ example: 'jane.doe@example.com' })
  @IsEmail()
  donorEmail!: string;

  @ApiProperty({ example: 250, minimum: 1 })
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  amount!: number;

  @ApiProperty({ example: 'USD', minLength: 3, maxLength: 3 })
  @IsString()
  @Length(3, 3)
  currency!: string;

  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid',
  })
  @IsUUID()
  missionFieldId!: string;

  @ApiPropertyOptional({
    example: '123e4567-e89b-12d3-a456-426614174001',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID()
  missionFieldNeedId?: string;

  @ApiProperty({
    enum: PaymentProviderName,
    example: PaymentProviderName.STRIPE,
  })
  @IsEnum(PaymentProviderName)
  provider!: PaymentProviderName;
}
