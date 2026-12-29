import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { DataSource, Raw, Repository } from 'typeorm';
import { FamilyMember } from '../family-members/entities/family-member.entity';
import { Missionary } from '../missionaries/entities/missionary.entity';
import { Role } from '../roles/entities/role.entity';
import {
  MISSIONARY_ROLE_NAME,
  SUPER_ADMIN_ROLE_NAME,
} from '../roles/role.constants';
import { MissionaryStatus } from '../missionaries/entities/missionary.entity';
import type { MissionarySignupDto } from '../auth/dto/missionary-signup.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User } from './entities/user.entity';
import { NotificationsService } from '../notifications/notifications.service';

const SALT_ROUNDS = 12;

export interface AuthenticatedUser {
  id: string;
  email: string;
  missionaryId: string | null;
  permissions: string[];
  roleNames: string[];
}

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    private readonly dataSource: DataSource,
    private readonly notificationsService: NotificationsService,
  ) {}

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({
      where: {
        email: Raw((alias) => `LOWER(${alias}) = LOWER(:email)`, {
          email: email.trim(),
        }),
      },
      relations: { roles: { permissions: true } },
    });
  }

  async findForAuthentication(id: string): Promise<AuthenticatedUser> {
    const user = await this.usersRepository.findOne({
      where: { id, isActive: true },
      relations: { roles: { permissions: true } },
    });
    if (!user) throw new UnauthorizedException('Invalid credentials');

    return {
      id: user.id,
      email: user.email,
      missionaryId: user.missionaryId,
      roleNames: user.roles.map((role) => role.name),
      permissions: [
        ...new Set(
          user.roles.flatMap((role) =>
            role.permissions.map((permission) => permission.code),
          ),
        ),
      ],
    };
  }

  async validateCredentials(
    email: string,
    password: string,
  ): Promise<User | null> {
    const user = await this.findByEmail(email);
    if (!user || !user.isActive) return null;
    const matches = await bcrypt.compare(password, user.passwordHash);
    return matches ? user : null;
  }

  async findAll() {
    const users = await this.usersRepository.find({
      relations: { roles: true },
      order: { createdAt: 'DESC' },
    });
    return users.map((user) => this.toResponse(user));
  }

  async findById(id: string) {
    const user = await this.usersRepository.findOne({
      where: { id },
      relations: { roles: true },
    });
    if (!user) throw new NotFoundException('User not found');
    return this.toResponse(user);
  }

  async create(dto: CreateUserDto) {
    const existing = await this.findByEmail(dto.email);
    if (existing) throw new ConflictException('Email already in use');

    const user = await this.dataSource.transaction(async (manager) => {
      const roles = await manager.getRepository(Role).find({
        where: dto.roleNames.map((name) => ({ name })),
      });
      if (roles.length !== new Set(dto.roleNames).size) {
        throw new BadRequestException('One or more role names are invalid');
      }

      const missionary = dto.missionaryId
        ? await manager.getRepository(Missionary).findOne({
            where: { id: dto.missionaryId },
          })
        : null;
      if (dto.missionaryId && !missionary) {
        throw new BadRequestException('Missionary profile not found');
      }

      const familyMember = dto.familyMemberId
        ? await manager.getRepository(FamilyMember).findOne({
            where: { id: dto.familyMemberId },
          })
        : null;
      if (dto.familyMemberId && !familyMember) {
        throw new BadRequestException('Family member profile not found');
      }

      const repository = manager.getRepository(User);
      const created = repository.create({
        email: dto.email.trim().toLowerCase(),
        name: dto.name,
        photoUrl: dto.photoUrl?.trim() || null,
        passwordHash: await bcrypt.hash(dto.password, SALT_ROUNDS),
        roles,
        missionaryProfile: missionary,
        missionaryId: missionary?.id ?? null,
        familyMemberProfile: familyMember,
        familyMemberId: familyMember?.id ?? null,
      });
      return repository.save(created);
    });

    const response = await this.findById(user.id);
    await this.sendWelcomeEmail(response.email, response.name, dto.roleNames);
    return response;
  }

  async registerMissionary(dto: MissionarySignupDto) {
    const email = dto.email.trim().toLowerCase();
    if (await this.findByEmail(email)) {
      throw new ConflictException('Email already in use');
    }

    const passwordHash = await bcrypt.hash(dto.password, SALT_ROUNDS);
    const user = await this.dataSource.transaction(async (manager) => {
      const missionariesRepository = manager.getRepository(Missionary);
      const existingProfile = await missionariesRepository.findOne({
        where: {
          email: Raw((alias) => `LOWER(${alias}) = LOWER(:email)`, { email }),
        },
      });
      if (existingProfile) {
        throw new ConflictException(
          'A missionary profile with this email already exists; contact an administrator',
        );
      }

      const missionaryRole = await manager.getRepository(Role).findOne({
        where: { name: MISSIONARY_ROLE_NAME },
      });
      if (!missionaryRole) {
        throw new InternalServerErrorException(
          'Missionary role is missing; run migrations first',
        );
      }

      const photoUrl = dto.photoUrl?.trim() || undefined;
      const missionary = await missionariesRepository.save(
        missionariesRepository.create({
          fullName: dto.fullName.trim(),
          email,
          ...(dto.bio !== undefined ? { bio: dto.bio } : {}),
          ...(dto.phone !== undefined ? { phone: dto.phone.trim() } : {}),
          ...(photoUrl !== undefined ? { photoUrl } : {}),
          status: MissionaryStatus.ACTIVE,
          assignedAt: null,
          missionFieldId: null,
        }),
      );

      const repository = manager.getRepository(User);
      const created = repository.create({
        email,
        name: missionary.fullName,
        photoUrl: photoUrl ?? null,
        passwordHash,
        roles: [missionaryRole],
        missionaryProfile: missionary,
        missionaryId: missionary.id,
        familyMemberProfile: null,
        familyMemberId: null,
      });
      return repository.save(created);
    });

    const response = await this.findById(user.id);
    await this.sendWelcomeEmail(
      response.email,
      response.name,
      response.roles.map(({ name }) => name),
    );
    return { ...response, missionaryId: user.missionaryId };
  }

  async update(id: string, dto: UpdateUserDto) {
    const user = await this.usersRepository.findOne({
      where: { id },
      relations: { roles: true },
    });
    if (!user) throw new NotFoundException('User not found');

    const normalizedEmail = dto.email?.trim().toLowerCase();
    if (normalizedEmail && normalizedEmail !== user.email.toLowerCase()) {
      const existing = await this.findByEmail(normalizedEmail);
      if (existing && existing.id !== user.id) {
        throw new ConflictException('Email already in use');
      }
      user.email = normalizedEmail;
    }
    if (dto.name !== undefined) user.name = dto.name;
    if (dto.photoUrl !== undefined) {
      user.photoUrl = dto.photoUrl?.trim() || null;
    }
    if (dto.password) {
      user.passwordHash = await bcrypt.hash(dto.password, SALT_ROUNDS);
    }
    if (dto.roleNames) {
      const roles = await this.dataSource.getRepository(Role).find({
        where: dto.roleNames.map((name) => ({ name })),
      });
      if (roles.length !== new Set(dto.roleNames).size) {
        throw new BadRequestException('One or more role names are invalid');
      }
      if (
        user.isActive &&
        user.roles.some((role) => role.name === SUPER_ADMIN_ROLE_NAME) &&
        !dto.roleNames.includes(SUPER_ADMIN_ROLE_NAME)
      ) {
        await this.ensureAnotherSuperAdminRemains();
      }
      user.roles = roles;
    }
    if (dto.missionaryId !== undefined) {
      const missionary = dto.missionaryId
        ? await this.dataSource.getRepository(Missionary).findOne({
            where: { id: dto.missionaryId },
          })
        : null;
      if (dto.missionaryId && !missionary) {
        throw new BadRequestException('Missionary profile not found');
      }
      user.missionaryProfile = missionary;
      user.missionaryId = missionary?.id ?? null;
    }
    if (dto.familyMemberId !== undefined) {
      const familyMember = dto.familyMemberId
        ? await this.dataSource.getRepository(FamilyMember).findOne({
            where: { id: dto.familyMemberId },
          })
        : null;
      if (dto.familyMemberId && !familyMember) {
        throw new BadRequestException('Family member profile not found');
      }
      user.familyMemberProfile = familyMember;
      user.familyMemberId = familyMember?.id ?? null;
    }

    await this.usersRepository.save(user);
    if (dto.photoUrl !== undefined && user.missionaryId) {
      await this.dataSource
        .getRepository(Missionary)
        .update({ id: user.missionaryId }, { photoUrl: user.photoUrl ?? null });
    }
    return this.findById(user.id);
  }

  async deactivate(id: string) {
    const user = await this.usersRepository.findOne({
      where: { id },
      relations: { roles: true },
    });
    if (!user) throw new NotFoundException('User not found');
    if (
      user.isActive &&
      user.roles.some((role) => role.name === SUPER_ADMIN_ROLE_NAME)
    ) {
      await this.ensureAnotherSuperAdminRemains();
    }
    user.isActive = false;
    await this.usersRepository.save(user);
    return this.toResponse(user);
  }

  private toResponse(user: User) {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      photoUrl: user.photoUrl ?? null,
      isActive: user.isActive,
      roles: (user.roles ?? []).map(({ id, name }) => ({
        id,
        name,
      })),
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  private async sendWelcomeEmail(
    email: string,
    name: string,
    roleNames: string[],
  ): Promise<void> {
    try {
      await this.notificationsService.sendWelcomeEmail(email, name, roleNames);
    } catch (error) {
      this.logger.error(
        `Welcome email delivery failed for ${email}`,
        error instanceof Error ? error.message : String(error),
      );
    }
  }

  private async ensureAnotherSuperAdminRemains(): Promise<void> {
    const activeSuperAdmins = await this.usersRepository
      .createQueryBuilder('user')
      .innerJoin('user.roles', 'role')
      .where('user.isActive = :isActive', { isActive: true })
      .andWhere('role.name = :name', { name: SUPER_ADMIN_ROLE_NAME })
      .getCount();

    if (activeSuperAdmins <= 1) {
      throw new ConflictException(
        'The last active super administrator cannot be removed or deactivated',
      );
    }
  }
}
