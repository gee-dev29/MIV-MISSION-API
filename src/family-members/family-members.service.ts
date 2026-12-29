import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FamilyMember } from './entities/family-member.entity';
import { CreateFamilyMemberDto } from './dto/create-family-member.dto';
import { UpdateFamilyMemberDto } from './dto/update-family-member.dto';
import {
  MISSIONARY_ROLE_NAME,
  SUPER_ADMIN_ROLE_NAME,
} from '../roles/role.constants';
import { AuthenticatedUser } from '../users/users.service';

@Injectable()
export class FamilyMembersService {
  constructor(
    @InjectRepository(FamilyMember)
    private readonly familyMembersRepository: Repository<FamilyMember>,
  ) {}

  async findAllForMissionary(missionaryId: string): Promise<FamilyMember[]> {
    return this.familyMembersRepository.find({ where: { missionaryId } });
  }

  async findOne(id: string): Promise<FamilyMember> {
    const member = await this.familyMembersRepository.findOne({
      where: { id },
    });
    if (!member) throw new NotFoundException('Family member not found');
    return member;
  }

  async create(
    dto: CreateFamilyMemberDto,
    user: AuthenticatedUser,
  ): Promise<FamilyMember> {
    if (
      user.roleNames.includes(MISSIONARY_ROLE_NAME) &&
      (!user.missionaryId || dto.missionaryId !== user.missionaryId)
    ) {
      throw new ForbiddenException(
        'You can only add family members to your own missionary profile',
      );
    }

    const member = this.familyMembersRepository.create(dto);
    return this.familyMembersRepository.save(member);
  }

  async update(
    id: string,
    dto: UpdateFamilyMemberDto,
    user: AuthenticatedUser,
  ): Promise<FamilyMember> {
    const member = await this.findOne(id);
    this.assertCanManage(member, user);
    Object.assign(member, dto);
    return this.familyMembersRepository.save(member);
  }

  async remove(id: string, user: AuthenticatedUser): Promise<void> {
    const member = await this.findOne(id);
    this.assertCanManage(member, user);
    await this.familyMembersRepository.remove(member);
  }

  private assertCanManage(member: FamilyMember, user: AuthenticatedUser): void {
    const isMissionaryOnly =
      user.roleNames.includes(MISSIONARY_ROLE_NAME) &&
      !user.roleNames.includes(SUPER_ADMIN_ROLE_NAME);
    if (!isMissionaryOnly) return;
    if (!user.missionaryId || member.missionaryId !== user.missionaryId) {
      throw new ForbiddenException(
        'You can only manage family members on your own missionary profile',
      );
    }
  }
}
