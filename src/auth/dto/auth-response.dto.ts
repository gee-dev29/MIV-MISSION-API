import { ApiProperty } from '@nestjs/swagger';

export class AuthRoleDto {
  @ApiProperty({ example: 'Super administrator' })
  name!: string;
}

export class AuthUserDto {
  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid',
  })
  id!: string;

  @ApiProperty({ example: 'admin@mivmission.org' })
  email!: string;

  @ApiProperty({ example: 'Super Admin' })
  name!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    format: 'url',
    example: 'https://example.com/profile.jpg',
  })
  photoUrl!: string | null;

  @ApiProperty({ type: [AuthRoleDto] })
  roles!: AuthRoleDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    format: 'uuid',
    example: '123e4567-e89b-12d3-a456-426614174001',
  })
  missionaryId!: string | null;
}

export class AuthResponseDto {
  @ApiProperty({
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    description: 'JWT Bearer access token.',
  })
  accessToken!: string;

  @ApiProperty({ type: AuthUserDto })
  user!: AuthUserDto;
}
