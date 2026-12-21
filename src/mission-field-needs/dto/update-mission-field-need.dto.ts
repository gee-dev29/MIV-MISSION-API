import { PartialType } from '@nestjs/swagger';
import { OmitType } from '@nestjs/swagger';
import { CreateMissionFieldNeedDto } from './create-mission-field-need.dto';

export class UpdateMissionFieldNeedDto extends PartialType(
  OmitType(CreateMissionFieldNeedDto, ['missionFieldId'] as const),
) {}
