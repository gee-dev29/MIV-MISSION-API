import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { MissionaryPosting } from '../missionaries/entities/missionary-posting.entity';
import { AuthenticatedUser } from '../users/users.service';
import { MISSIONARY_ROLE_NAME } from '../roles/role.constants';
import {
  MissionFieldNeed,
  MissionFieldNeedStatus,
} from './entities/mission-field-need.entity';
import { CreateMissionFieldNeedDto } from './dto/create-mission-field-need.dto';
import { UpdateMissionFieldNeedDto } from './dto/update-mission-field-need.dto';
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
  ): Promise<MissionFieldNeed[]> {
    return this.needsRepository.find({
      where: {
        missionFieldId,
        verificationStatus: VerificationStatus.VERIFIED,
      },
      order: { priority: 'ASC' },
    });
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
    if (!user.roleNames.includes(MISSIONARY_ROLE_NAME) || !user.missionaryId) {
      throw new ForbiddenException(
        'Only missionary accounts can submit mission field needs',
      );
    }

    const activePosting = await this.missionaryPostingsRepository.findOne({
      where: {
        missionaryId: user.missionaryId,
        missionFieldId: dto.missionFieldId,
        endedAt: IsNull(),
      },
      select: { id: true },
    });
    if (!activePosting) {
      throw new ForbiddenException(
        'You can only submit needs for your currently assigned mission field',
      );
    }

    const need = this.needsRepository.create(dto);
    return this.needsRepository.save(need);
  }

  async update(
    id: string,
    dto: UpdateMissionFieldNeedDto,
  ): Promise<MissionFieldNeed> {
    const need = await this.findOneAdmin(id);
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
