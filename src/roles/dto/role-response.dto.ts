import { ApiProperty } from '@nestjs/swagger';

export class PermissionSummaryDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'GET' })
  method!: string;

  @ApiProperty({ example: '/users' })
  path!: string;
}

export class RoleResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Super administrator' })
  name!: string;

  @ApiProperty({ example: false })
  isSystem!: boolean;

  @ApiProperty({ type: [PermissionSummaryDto] })
  permissions!: PermissionSummaryDto[];

  @ApiProperty({ format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ format: 'date-time' })
  updatedAt!: Date;
}
