import { PartialType } from '@nestjs/swagger';
import { CreateMissionaryDto } from './create-missionary.dto';

export class UpdateMissionaryDto extends PartialType(CreateMissionaryDto) {}
