import { ForbiddenException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AuthenticatedUser } from '../users/users.service';
import { FamilyRelationship } from './entities/family-member.entity';
import { FamilyMember } from './entities/family-member.entity';
import { FamilyMembersService } from './family-members.service';

describe('FamilyMembersService.create', () => {
  let service: FamilyMembersService;
  let familyMembersRepository: { create: jest.Mock; save: jest.Mock };

  const dto = {
    missionaryId: 'missionary-1',
    fullName: 'Mary Doe',
    relationship: FamilyRelationship.SPOUSE,
  };
  const missionaryUser: AuthenticatedUser = {
    id: 'user-1',
    email: 'missionary@example.com',
    missionaryId: 'missionary-1',
    permissions: ['family_members.create'],
    roleNames: ['Missionary'],
  };

  beforeEach(async () => {
    familyMembersRepository = {
      create: jest.fn((value: Partial<FamilyMember>) => value),
      save: jest.fn((value: Partial<FamilyMember>) => Promise.resolve(value)),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        FamilyMembersService,
        {
          provide: getRepositoryToken(FamilyMember),
          useValue: familyMembersRepository,
        },
      ],
    }).compile();

    service = moduleRef.get(FamilyMembersService);
  });

  it('allows a missionary to add a family member to their own profile', async () => {
    await service.create(dto, missionaryUser);

    expect(familyMembersRepository.create).toHaveBeenCalledWith(dto);
    expect(familyMembersRepository.save).toHaveBeenCalled();
  });

  it('rejects a missionary adding a family member to another profile', async () => {
    await expect(
      service.create({ ...dto, missionaryId: 'missionary-2' }, missionaryUser),
    ).rejects.toBeInstanceOf(ForbiddenException);

    expect(familyMembersRepository.create).not.toHaveBeenCalled();
    expect(familyMembersRepository.save).not.toHaveBeenCalled();
  });

  it('rejects a missionary account without a linked profile', async () => {
    await expect(
      service.create(dto, { ...missionaryUser, missionaryId: null }),
    ).rejects.toBeInstanceOf(ForbiddenException);

    expect(familyMembersRepository.create).not.toHaveBeenCalled();
  });

  it('preserves administrative creation for another profile', async () => {
    const adminUser = {
      ...missionaryUser,
      missionaryId: null,
      roleNames: ['Super administrator'],
      permissions: ['family_members.create'],
    };

    await service.create(dto, adminUser);

    expect(familyMembersRepository.create).toHaveBeenCalledWith(dto);
    expect(familyMembersRepository.save).toHaveBeenCalled();
  });
});
