import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MissionField } from './entities/mission-field.entity';
import { MissionaryPosting } from '../missionaries/entities/missionary-posting.entity';
import { CreateMissionFieldDto } from './dto/create-mission-field.dto';
import { UpdateMissionFieldDto } from './dto/update-mission-field.dto';
import { VerifyDto } from '../common/dto/verify.dto';
import { VerificationStatus } from '../common/enums/verification-status.enum';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class MissionFieldsService {
  constructor(
    @InjectRepository(MissionField)
    private readonly missionFieldsRepository: Repository<MissionField>,
    @InjectRepository(MissionaryPosting)
    private readonly missionaryPostingsRepository: Repository<MissionaryPosting>,
    private readonly notificationsService: NotificationsService,
  ) {}

  async findAllPublic(query: PaginationQueryDto & { country?: string }) {
    const { page = 1, limit = 20, country } = query;
    const [data, total] = await this.missionFieldsRepository.findAndCount({
      where: {
        verificationStatus: VerificationStatus.VERIFIED,
        ...(country ? { country } : {}),
      },
      relations: { needs: true, missionaries: true },
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });
    return {
      data: data.map((field) => ({
        ...field,
        needs: field.needs.filter(
          (need) => need.verificationStatus === VerificationStatus.VERIFIED,
        ),
        missionaries: field.missionaries.map((missionary) => ({
          id: missionary.id,
          fullName: missionary.fullName,
          bio: missionary.bio,
          photoUrl: missionary.photoUrl,
          status: missionary.status,
        })),
      })),
      total,
      page,
      limit,
    };
  }

  async findAllAdmin(query: PaginationQueryDto) {
    const { page = 1, limit = 20 } = query;
    const [data, total] = await this.missionFieldsRepository.findAndCount({
      relations: { needs: true, missionaries: true },
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });
    return { data, total, page, limit };
  }

  async findOnePublic(id: string): Promise<MissionField> {
    const missionField = await this.missionFieldsRepository.findOne({
      where: { id, verificationStatus: VerificationStatus.VERIFIED },
      relations: { needs: true, missionaries: { familyMembers: true } },
    });
    if (!missionField) throw new NotFoundException('Mission field not found');
    missionField.needs = missionField.needs.filter(
      (need) => need.verificationStatus === VerificationStatus.VERIFIED,
    );
    missionField.missionaries = missionField.missionaries.map((missionary) => {
      missionary.email = '';
      missionary.phone = '';
      return missionary;
    });
    return missionField;
  }

  async findOneAdmin(id: string): Promise<MissionField> {
    const missionField = await this.missionFieldsRepository.findOne({
      where: { id },
      relations: { needs: true, missionaries: { familyMembers: true } },
    });
    if (!missionField) throw new NotFoundException('Mission field not found');
    return missionField;
  }

  async create(dto: CreateMissionFieldDto): Promise<MissionField> {
    const missionField = this.missionFieldsRepository.create(dto);
    return this.missionFieldsRepository.save(missionField);
  }

  async update(id: string, dto: UpdateMissionFieldDto): Promise<MissionField> {
    const missionField = await this.findOneAdmin(id);
    Object.assign(missionField, dto);
    return this.missionFieldsRepository.save(missionField);
  }

  async remove(id: string): Promise<void> {
    const missionField = await this.findOneAdmin(id);
    const postingCount = await this.missionaryPostingsRepository.count({
      where: { missionFieldId: id },
    });
    if (postingCount > 0) {
      throw new ConflictException(
        'A mission field with missionary posting history cannot be deleted',
      );
    }
    await this.missionFieldsRepository.remove(missionField);
  }

  async findMissionaryHistory(id: string) {
    const missionField = await this.missionFieldsRepository.findOne({
      where: { id, verificationStatus: VerificationStatus.VERIFIED },
      select: { id: true },
    });
    if (!missionField) throw new NotFoundException('Mission field not found');

    const postings = await this.missionaryPostingsRepository.find({
      where: { missionFieldId: id },
      order: { startedAt: 'DESC', createdAt: 'DESC' },
    });

    return postings.map((posting) => ({
      id: posting.id,
      missionaryName: posting.missionaryName,
      startedAt: posting.startedAt,
      endedAt: posting.endedAt,
      isCurrent: posting.endedAt === null,
    }));
  }

  async verify(id: string, dto: VerifyDto): Promise<MissionField> {
    const missionField = await this.findOneAdmin(id);
    missionField.verificationStatus = dto.status;
    missionField.verificationNote = dto.note ?? null;
    const saved = await this.missionFieldsRepository.save(missionField);
    if (saved.contactEmail) {
      await this.notificationsService.sendVerificationDecisionNotice(
        saved.contactEmail,
        saved.name,
        dto.status,
        dto.note,
      );
    }
    return saved;
  }
}
