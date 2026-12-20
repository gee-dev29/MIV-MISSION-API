import { PartialType, OmitType } from '@nestjs/swagger';
import { CreateFamilyMemberDto } from './create-family-member.dto';

export class UpdateFamilyMemberDto extends PartialType(
  OmitType(CreateFamilyMemberDto, ['missionaryId'] as const),
) {}
