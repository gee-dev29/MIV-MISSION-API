import { ApiProperty } from '@nestjs/swagger';
import { FamilyRelationship } from '../entities/family-member.entity';

export class FamilyMemberResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Jane Doe' })
  fullName!: string;

  @ApiProperty({ enum: FamilyRelationship, example: FamilyRelationship.SPOUSE })
  relationship!: FamilyRelationship;

  @ApiProperty({ type: String, nullable: true, format: 'date' })
  dateOfBirth!: Date | null;

  @ApiProperty({ type: String, nullable: true, format: 'url' })
  photoUrl!: string | null;

  @ApiProperty({ format: 'uuid' })
  missionaryId!: string;

  @ApiProperty({ format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ format: 'date-time' })
  updatedAt!: Date;
}
