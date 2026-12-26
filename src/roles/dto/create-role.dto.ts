import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateRoleDto {
  @ApiProperty({ example: 'Donation auditor' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;
}
