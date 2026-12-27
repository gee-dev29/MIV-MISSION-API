import { ApiProperty } from '@nestjs/swagger';
import { MissionFieldResponseDto } from '../../mission-fields/dto/mission-field-response.dto';
import { MissionaryResponseDto } from './missionary-response.dto';

export class AssignmentAdministratorDto {
  @ApiProperty({ example: 'Admin User' })
  name!: string;

  @ApiProperty({ example: 'admin@mivmission.org' })
  email!: string;

  @ApiProperty({ type: [String], example: ['Super administrator'] })
  roles!: string[];
}

export class AssignmentNotificationDto {
  @ApiProperty({ example: 'jane@example.com' })
  email!: string;

  @ApiProperty({ example: 'Jane Doe' })
  name!: string;

  @ApiProperty({ type: MissionFieldResponseDto })
  missionField!: MissionFieldResponseDto;

  @ApiProperty({ type: String, format: 'date' })
  assignedAt!: Date;

  @ApiProperty({ type: AssignmentAdministratorDto })
  administrator!: AssignmentAdministratorDto;
}

export class MissionaryUpdateResponseDto {
  @ApiProperty({ type: MissionaryResponseDto })
  missionary!: MissionaryResponseDto;

  @ApiProperty({
    type: AssignmentNotificationDto,
    nullable: true,
    description:
      'Present only when the mission field assignment changed and a notification was queued',
  })
  assignmentNotification!: AssignmentNotificationDto | null;
}
