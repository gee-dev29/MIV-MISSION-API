import { PartialType } from '@nestjs/swagger';
import { CreateMissionFieldDto } from './create-mission-field.dto';

export class UpdateMissionFieldDto extends PartialType(CreateMissionFieldDto) {}
