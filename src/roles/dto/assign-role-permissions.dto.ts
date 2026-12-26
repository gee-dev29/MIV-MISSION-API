import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsString } from 'class-validator';

export class AssignRolePermissionsDto {
  @ApiProperty({
    type: [String],
    example: ['donations.read', 'reports.read'],
    description:
      'Permission codes from GET /permissions. An empty array removes all permissions.',
  })
  @IsArray()
  @IsString({ each: true })
  permissionCodes!: string[];
}
