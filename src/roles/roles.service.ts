import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Permission } from './entities/permission.entity';
import { Role } from './entities/role.entity';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { AssignRolePermissionsDto } from './dto/assign-role-permissions.dto';
import { SUPER_ADMIN_ROLE_NAME } from './role.constants';

@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(Role)
    private readonly rolesRepository: Repository<Role>,
    @InjectRepository(Permission)
    private readonly permissionsRepository: Repository<Permission>,
  ) {}

  async findAll() {
    const roles = await this.rolesRepository.find({
      relations: { permissions: true },
      order: { name: 'ASC' },
    });
    return roles.map((role) => this.toResponse(role));
  }

  async findPermissions() {
    return this.permissionsRepository.find({
      order: { method: 'ASC', path: 'ASC' },
    });
  }

  async create(dto: CreateRoleDto) {
    const existing = await this.rolesRepository.findOne({
      where: { name: dto.name },
    });
    if (existing) throw new ConflictException('Role name already exists');

    const role = this.rolesRepository.create({
      name: dto.name,
      isSystem: false,
      permissions: [],
    });
    return this.toResponse(await this.rolesRepository.save(role));
  }

  async update(id: string, dto: UpdateRoleDto) {
    const role = await this.findRole(id);
    if (dto.name !== undefined && dto.name !== role.name) {
      if (role.name === SUPER_ADMIN_ROLE_NAME) {
        throw new ConflictException(
          'The super administrator role name cannot be changed',
        );
      }

      const existing = await this.rolesRepository.findOne({
        where: { name: dto.name },
      });
      if (existing) throw new ConflictException('Role name already exists');
      role.name = dto.name;
    }
    return this.toResponse(await this.rolesRepository.save(role));
  }

  async assignPermissions(id: string, dto: AssignRolePermissionsDto) {
    const role = await this.findRole(id);
    if (role.name === SUPER_ADMIN_ROLE_NAME) {
      throw new ConflictException(
        'Permissions for the super administrator role cannot be changed',
      );
    }
    const uniqueCodes = [...new Set(dto.permissionCodes)];
    const permissions = uniqueCodes.length
      ? await this.permissionsRepository.find({
          where: { code: In(uniqueCodes) },
        })
      : [];
    if (permissions.length !== uniqueCodes.length) {
      throw new BadRequestException(
        'One or more permission codes are not in the route catalog',
      );
    }

    role.permissions = permissions;
    return this.toResponse(await this.rolesRepository.save(role));
  }

  async remove(id: string) {
    const role = await this.rolesRepository.findOne({
      where: { id },
      relations: { users: true },
    });
    if (!role) throw new NotFoundException('Role not found');
    if (role.isSystem) {
      throw new ConflictException('System roles cannot be deleted');
    }
    if (role.users.length) {
      throw new ConflictException('Role is assigned to one or more users');
    }
    await this.rolesRepository.remove(role);
    return { id, deleted: true };
  }

  private async findRole(id: string): Promise<Role> {
    const role = await this.rolesRepository.findOne({
      where: { id },
      relations: { permissions: true },
    });
    if (!role) throw new NotFoundException('Role not found');
    return role;
  }

  private toResponse(role: Role) {
    return {
      id: role.id,
      name: role.name,
      isSystem: role.isSystem,
      permissions: (role.permissions ?? []).map(({ id, method, path }) => ({
        id,
        method,
        path,
      })),
      createdAt: role.createdAt,
      updatedAt: role.updatedAt,
    };
  }
}
