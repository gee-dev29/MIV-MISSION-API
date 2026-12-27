import { ApiProperty } from '@nestjs/swagger';
import { MissionaryStatus } from '../entities/missionary.entity';
import { FamilyMemberResponseDto } from '../../family-members/dto/family-member-response.dto';
import { MissionFieldResponseDto } from '../../mission-fields/dto/mission-field-response.dto';

export class MissionaryResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Jane Doe' })
  fullName!: string;

  @ApiProperty({ type: String, nullable: true })
  bio!: string | null;

  @ApiProperty({ type: String, nullable: true, format: 'url' })
  photoUrl!: string | null;

  @ApiProperty({ type: String, nullable: true, format: 'email' })
  email!: string | null;

  @ApiProperty({ type: String, nullable: true })
  phone!: string | null;

  @ApiProperty({ enum: MissionaryStatus, example: MissionaryStatus.ACTIVE })
  status!: MissionaryStatus;

  @ApiProperty({ type: String, nullable: true, format: 'date' })
  assignedAt!: Date | null;

  @ApiProperty({ type: String, nullable: true, format: 'uuid' })
  missionFieldId!: string | null;

  @ApiProperty({ type: MissionFieldResponseDto, nullable: true })
  missionField!: MissionFieldResponseDto | null;

  @ApiProperty({ type: [FamilyMemberResponseDto] })
  familyMembers!: FamilyMemberResponseDto[];

  @ApiProperty({ format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ format: 'date-time' })
  updatedAt!: Date;
}
