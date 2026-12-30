import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, IsNull, Repository } from 'typeorm';
import { Missionary } from './entities/missionary.entity';
import { MissionaryPosting } from './entities/missionary-posting.entity';
import { UpdateMissionaryDto } from './dto/update-missionary.dto';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { User } from '../users/entities/user.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { MissionField } from '../mission-fields/entities/mission-field.entity';
import { AuthenticatedUser } from '../users/users.service';

@Injectable()
export class MissionariesService {
  constructor(
    @InjectRepository(Missionary)
    private readonly missionariesRepository: Repository<Missionary>,
    private readonly dataSource: DataSource,
    private readonly notificationsService: NotificationsService,
  ) {}

  async findAll(query: PaginationQueryDto) {
    const { page = 1, limit = 20 } = query;
    const [data, total] = await this.missionariesRepository.findAndCount({
      relations: { familyMembers: true, missionField: true },
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });
    return { data, total, page, limit };
  }

  async findMe(user: AuthenticatedUser): Promise<Missionary> {
    if (!user.missionaryId) {
      throw new NotFoundException('Missionary profile not found');
    }
    return this.findOne(user.missionaryId);
  }

  async findOne(id: string): Promise<Missionary> {
    const missionary = await this.missionariesRepository.findOne({
      where: { id },
      relations: { familyMembers: true, missionField: true },
    });
    if (!missionary) throw new NotFoundException('Missionary not found');
    return missionary;
  }

  async update(
    id: string,
    dto: UpdateMissionaryDto,
    assigningUserId: string,
  ): Promise<Missionary> {
    const shouldNotifyAssignment =
      dto.missionFieldId !== undefined && dto.missionFieldId !== null;

    const { missionary: updatedMissionary, assignmentNotification } =
      await this.dataSource.transaction(async (manager) => {
        const missionariesRepository = manager.getRepository(Missionary);
        const postingsRepository = manager.getRepository(MissionaryPosting);
        const missionary = await missionariesRepository.findOne({
          where: { id },
        });
        if (!missionary) throw new NotFoundException('Missionary not found');

        const { missionFieldId, assignedAt, ...missionaryUpdates } = dto;
        Object.assign(missionary, missionaryUpdates);

        const isFieldChange =
          missionFieldId !== undefined &&
          missionFieldId !== (missionary.missionFieldId ?? null);
        if (shouldNotifyAssignment && isFieldChange) {
          this.notificationsService.assertEmailDeliveryConfigured();
        }

        const missionField =
          isFieldChange && missionFieldId
            ? await manager.getRepository(MissionField).findOne({
                where: { id: missionFieldId },
              })
            : null;
        if (isFieldChange && missionFieldId && !missionField) {
          throw new NotFoundException('Mission field not found');
        }

        const user =
          shouldNotifyAssignment && isFieldChange
            ? await manager.getRepository(User).findOne({
                where: { missionaryId: id, isActive: true },
              })
            : null;
        const recipientEmail = user?.email ?? missionary.email;
        if (shouldNotifyAssignment && isFieldChange && !recipientEmail) {
          throw new BadRequestException(
            'Missionary must have an email address before assigning a mission field',
          );
        }

        const assigningUser =
          shouldNotifyAssignment && isFieldChange
            ? await manager.getRepository(User).findOne({
                where: { id: assigningUserId, isActive: true },
                relations: { roles: true },
              })
            : null;
        if (shouldNotifyAssignment && isFieldChange && !assigningUser) {
          throw new NotFoundException('Assigning administrator not found');
        }

        if (isFieldChange) {
          const effectiveDate = this.toDate(assignedAt ?? this.today());
          const currentPosting = await postingsRepository.findOne({
            where: { missionaryId: id, endedAt: IsNull() },
          });

          if (currentPosting) {
            if (
              currentPosting.startedAt &&
              currentPosting.startedAt > effectiveDate
            ) {
              throw new BadRequestException(
                'The reassignment date cannot be before the current posting start date',
              );
            }
            currentPosting.endedAt = effectiveDate;
            await postingsRepository.save(currentPosting);
          }

          missionary.missionFieldId = missionFieldId ?? null;
          missionary.assignedAt = missionary.missionFieldId
            ? effectiveDate
            : null;

          if (missionary.missionFieldId) {
            await postingsRepository.save(
              this.createPosting(
                missionary,
                missionary.missionFieldId,
                effectiveDate,
              ),
            );
          }
        } else {
          if (assignedAt != null) {
            missionary.assignedAt = this.toDate(assignedAt);
          }

          const currentPosting = await postingsRepository.findOne({
            where: { missionaryId: id, endedAt: IsNull() },
          });
          if (currentPosting) {
            if (assignedAt != null) {
              currentPosting.startedAt = this.toDate(assignedAt);
            }
            currentPosting.missionaryName = missionary.fullName;
            await postingsRepository.save(currentPosting);
          } else if (missionary.missionFieldId) {
            const startedAt = missionary.assignedAt ?? this.today();
            missionary.assignedAt = startedAt;
            await postingsRepository.save(
              this.createPosting(
                missionary,
                missionary.missionFieldId,
                startedAt,
              ),
            );
          }
        }

        await missionariesRepository.save(missionary);
        if (dto.photoUrl !== undefined) {
          await manager
            .getRepository(User)
            .update(
              { missionaryId: id },
              { photoUrl: missionary.photoUrl ?? null },
            );
        }
        const savedMissionary =
          (await missionariesRepository.findOne({
            where: { id },
            relations: { familyMembers: true, missionField: true },
          })) ?? missionary;

        return {
          missionary: savedMissionary,
          assignmentNotification:
            shouldNotifyAssignment &&
            isFieldChange &&
            missionField &&
            recipientEmail &&
            assigningUser
              ? {
                  email: recipientEmail,
                  name: missionary.fullName,
                  missionField,
                  assignedAt: missionary.assignedAt ?? this.today(),
                  administrator: {
                    name: assigningUser.name,
                    email: assigningUser.email,
                    roles: assigningUser.roles.map(({ name }) => name),
                  },
                }
              : null,
        };
      });

    if (assignmentNotification) {
      await this.notificationsService.sendMissionaryAssignmentNotice(
        assignmentNotification.email,
        assignmentNotification.name,
        assignmentNotification.missionField,
        assignmentNotification.assignedAt,
        assignmentNotification.administrator,
      );
    }

    return updatedMissionary;
  }

  async remove(id: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const missionariesRepository = manager.getRepository(Missionary);
      const postingsRepository = manager.getRepository(MissionaryPosting);
      const missionary = await missionariesRepository.findOne({
        where: { id },
      });
      if (!missionary) throw new NotFoundException('Missionary not found');

      const currentPosting = await postingsRepository.findOne({
        where: { missionaryId: id, endedAt: IsNull() },
      });
      if (currentPosting) {
        const today = this.today();
        currentPosting.endedAt =
          currentPosting.startedAt && currentPosting.startedAt > today
            ? currentPosting.startedAt
            : today;
        await postingsRepository.save(currentPosting);
      }

      const usersRepository = manager.getRepository(User);
      const linkedUsers = await usersRepository.find({
        where: { missionaryId: id },
      });

      await missionariesRepository.remove(missionary);
      if (linkedUsers.length) {
        await usersRepository.remove(linkedUsers);
      }
    });
  }

  private createPosting(
    missionary: Missionary,
    missionFieldId: string,
    startedAt: Date,
  ): Partial<MissionaryPosting> {
    return {
      missionaryId: missionary.id,
      missionaryName: missionary.fullName,
      missionFieldId,
      startedAt,
      endedAt: null,
    };
  }

  private today(): Date {
    return this.toDate(new Date().toISOString().slice(0, 10));
  }

  private toDate(value: string | Date): Date {
    const dateOnly =
      value instanceof Date
        ? value.toISOString().slice(0, 10)
        : value.slice(0, 10);
    return new Date(`${dateOnly}T00:00:00.000Z`);
  }
}
