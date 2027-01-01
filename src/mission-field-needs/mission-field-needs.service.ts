import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { MissionaryPosting } from '../missionaries/entities/missionary-posting.entity';
import { PermissionCode } from '../common/permissions/permission-catalog';
import { AuthenticatedUser } from '../users/users.service';
import {
  MissionFieldNeed,
  MissionFieldNeedStatus,
} from './entities/mission-field-need.entity';
import { CreateMissionFieldNeedDto } from './dto/create-mission-field-need.dto';
import { UpdateMissionFieldNeedDto } from './dto/update-mission-field-need.dto';
import { CreateNeedBatchDto } from './dto/create-need-batch.dto';
import {
  MISSIONARY_ROLE_NAME,
  SUPER_ADMIN_ROLE_NAME,
} from '../roles/role.constants';
import { VerifyDto } from '../common/dto/verify.dto';
import { VerificationStatus } from '../common/enums/verification-status.enum';

@Injectable()
export class MissionFieldNeedsService {
  constructor(
    @InjectRepository(MissionFieldNeed)
    private readonly needsRepository: Repository<MissionFieldNeed>,
    @InjectRepository(MissionaryPosting)
    private readonly missionaryPostingsRepository: Repository<MissionaryPosting>,
  ) {}

  async findAllForMissionFieldPublic(
    missionFieldId: string,
    user?: AuthenticatedUser,
  ): Promise<MissionFieldNeed[]> {
    if (user && (await this.canViewAllNeeds(missionFieldId, user))) {
      return this.findAllForMissionFieldAdmin(missionFieldId);
    }
    return this.needsRepository.find({
      where: {
        missionFieldId,
        verificationStatus: VerificationStatus.VERIFIED,
      },
      order: { priority: 'ASC' },
    });
  }

  private async canViewAllNeeds(
    missionFieldId: string,
    user: AuthenticatedUser,
  ): Promise<boolean> {
    if (
      user.permissions.includes(PermissionCode.MISSION_FIELD_NEEDS_READ_ADMIN)
    ) {
      return true;
    }
    if (!user.missionaryId) return false;
    const activePosting = await this.missionaryPostingsRepository.findOne({
      where: {
        missionaryId: user.missionaryId,
        missionFieldId,
        endedAt: IsNull(),
      },
      select: { id: true },
    });
    return activePosting !== null;
  }

  async findAllForMissionFieldAdmin(
    missionFieldId: string,
  ): Promise<MissionFieldNeed[]> {
    return this.needsRepository.find({
      where: { missionFieldId },
      order: { priority: 'ASC' },
    });
  }

  async findOneAdmin(id: string): Promise<MissionFieldNeed> {
    const need = await this.needsRepository.findOne({ where: { id } });
    if (!need) throw new NotFoundException('Mission field need not found');
    return need;
  }

  async findOnePublic(id: string): Promise<MissionFieldNeed> {
    const need = await this.needsRepository.findOne({
      where: { id, verificationStatus: VerificationStatus.VERIFIED },
    });
    if (!need) throw new NotFoundException('Mission field need not found');
    return need;
  }

  async create(
    dto: CreateMissionFieldNeedDto,
    user: AuthenticatedUser,
  ): Promise<MissionFieldNeed> {
    await this.assertCanSubmit(dto.missionFieldId, user);

    const need = this.needsRepository.create(dto);
    return this.needsRepository.save(need);
  }

  async createBatch(
    dto: CreateNeedBatchDto,
    user: AuthenticatedUser,
  ): Promise<{ needs: MissionFieldNeed[]; totalCost: number }> {
    await this.assertCanSubmit(dto.missionFieldId, user);

    const totalCost = dto.needs.reduce(
      (sum, item) => sum + Number(item.cost),
      0,
    );
    const needs = this.needsRepository.create(
      dto.needs.map((item) => ({
        type: item.type,
        description: item.description,
        cost: item.cost,
        targetAmount: item.targetAmount ?? item.cost,
        priority: item.priority ?? 3,
        attachmentUrls: item.attachmentUrls,
        missionFieldId: dto.missionFieldId,
      })),
    );
    const saved = await this.needsRepository.save(needs);
    return { needs: saved, totalCost };
  }

  private async assertCanSubmit(
    missionFieldId: string,
    user: AuthenticatedUser,
  ): Promise<void> {
    if (!user.roleNames.includes(MISSIONARY_ROLE_NAME) || !user.missionaryId) {
      throw new ForbiddenException(
        'Only missionary accounts can submit mission field needs',
      );
    }

    const activePosting = await this.missionaryPostingsRepository.findOne({
      where: {
        missionaryId: user.missionaryId,
        missionFieldId,
        endedAt: IsNull(),
      },
      select: { id: true },
    });
    if (!activePosting) {
      throw new ForbiddenException(
        'You can only submit needs for your currently assigned mission field',
      );
    }
  }

  private async assertCanUpdateNeed(
    need: MissionFieldNeed,
    user: AuthenticatedUser,
  ): Promise<void> {
    const isMissionaryOnly =
      user.roleNames.includes(MISSIONARY_ROLE_NAME) &&
      !user.roleNames.includes(SUPER_ADMIN_ROLE_NAME);
    if (!isMissionaryOnly) return;
    if (!user.missionaryId) {
      throw new ForbiddenException(
        'Only missionary accounts can submit mission field needs',
      );
    }

    const activePosting = await this.missionaryPostingsRepository.findOne({
      where: {
        missionaryId: user.missionaryId,
        missionFieldId: need.missionFieldId,
        endedAt: IsNull(),
      },
      select: { id: true },
    });
    if (!activePosting) {
      throw new ForbiddenException(
        'You can only update needs for your currently assigned mission field',
      );
    }
  }

  async update(
    id: string,
    dto: UpdateMissionFieldNeedDto,
    user: AuthenticatedUser,
  ): Promise<MissionFieldNeed> {
    const need = await this.findOneAdmin(id);
    await this.assertCanUpdateNeed(need, user);
    Object.assign(need, dto);
    return this.needsRepository.save(need);
  }

  async remove(id: string): Promise<void> {
    const need = await this.findOneAdmin(id);
    await this.needsRepository.remove(need);
  }

  async verify(id: string, dto: VerifyDto): Promise<MissionFieldNeed> {
    const need = await this.findOneAdmin(id);
    need.verificationStatus = dto.status;
    need.verificationNote = dto.note ?? null;
    return this.needsRepository.save(need);
  }

  async incrementRaised(id: string, amount: number): Promise<void> {
    const need = await this.findOneAdmin(id);
    need.amountRaised = Number(need.amountRaised) + Number(amount);
    if (need.amountRaised >= Number(need.targetAmount)) {
      need.status = MissionFieldNeedStatus.FULFILLED;
    }
    await this.needsRepository.save(need);
  }
}
