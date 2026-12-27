import { ApiProperty } from '@nestjs/swagger';

export class UserRoleSummaryDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Super administrator' })
  name!: string;
}

export class UserResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'admin@mivmission.org' })
  email!: string;

  @ApiProperty({ example: 'Super Admin' })
  name!: string;

  @ApiProperty({ type: String, nullable: true, format: 'url' })
  photoUrl!: string | null;

  @ApiProperty({ example: true })
  isActive!: boolean;

  @ApiProperty({ type: [UserRoleSummaryDto] })
  roles!: UserRoleSummaryDto[];

  @ApiProperty({ type: String, nullable: true, format: 'uuid' })
  missionaryId!: string | null;

  @ApiProperty({ type: String, nullable: true, format: 'uuid' })
  familyMemberId!: string | null;

  @ApiProperty({ format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ format: 'date-time' })
  updatedAt!: Date;
}
