import { ForbiddenException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { FindOneOptions } from 'typeorm';
import { MissionaryPosting } from '../missionaries/entities/missionary-posting.entity';
import { AuthenticatedUser } from '../users/users.service';
import { MissionFieldNeedType } from './entities/mission-field-need.entity';
import { MissionFieldNeed } from './entities/mission-field-need.entity';
import { MissionFieldNeedsService } from './mission-field-needs.service';

describe('MissionFieldNeedsService.create', () => {
  let service: MissionFieldNeedsService;
  let needsRepository: {
    create: jest.Mock;
    save: jest.Mock;
    find: jest.Mock;
  };
  let postingsRepository: {
    findOne: jest.Mock<
      Promise<MissionaryPosting | null>,
      [FindOneOptions<MissionaryPosting>]
    >;
  };

  const dto = {
    missionFieldId: 'field-1',
    type: MissionFieldNeedType.WATER,
    description: 'Build a clean water well',
    targetAmount: 5000,
    attachmentUrls: ['https://example.com/well-site.jpg'],
  };
  const missionaryUser: AuthenticatedUser = {
    id: 'user-1',
    email: 'missionary@example.com',
    missionaryId: 'missionary-1',
    permissions: ['mission_field_needs.create'],
    roleNames: ['Missionary'],
  };

  beforeEach(async () => {
    needsRepository = {
      create: jest.fn((value: Partial<MissionFieldNeed>) => value),
      save: jest.fn((value: Partial<MissionFieldNeed>) =>
        Promise.resolve(value),
      ),
      find: jest.fn().mockResolvedValue([]),
    };
    postingsRepository = {
      findOne: jest.fn<
        Promise<MissionaryPosting | null>,
        [FindOneOptions<MissionaryPosting>]
      >(),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        MissionFieldNeedsService,
        {
          provide: getRepositoryToken(MissionFieldNeed),
          useValue: needsRepository,
        },
        {
          provide: getRepositoryToken(MissionaryPosting),
          useValue: postingsRepository,
        },
      ],
    }).compile();

    service = moduleRef.get(MissionFieldNeedsService);
  });

  it('allows an assigned missionary to submit a need for their active field', async () => {
    postingsRepository.findOne.mockResolvedValue(
      Object.assign(new MissionaryPosting(), { id: 'posting-1' }),
    );

    await service.create(dto, missionaryUser);

    const postingFilter = postingsRepository.findOne.mock.calls[0]?.[0].where;
    if (!postingFilter || Array.isArray(postingFilter)) {
      throw new Error('Expected a single active posting filter');
    }
    expect(postingFilter.missionaryId).toBe(missionaryUser.missionaryId);
    expect(postingFilter.missionFieldId).toBe(dto.missionFieldId);
    expect(needsRepository.create).toHaveBeenCalledWith(dto);
    expect(needsRepository.save).toHaveBeenCalled();
  });

  it('rejects users without the Missionary role or linked missionary profile', async () => {
    const adminUser = {
      ...missionaryUser,
      missionaryId: null,
      roleNames: ['Super administrator'],
    };

    await expect(service.create(dto, adminUser)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(postingsRepository.findOne).not.toHaveBeenCalled();
    expect(needsRepository.create).not.toHaveBeenCalled();
  });

  it('rejects a missionary submitting a need outside their active assignment', async () => {
    postingsRepository.findOne.mockResolvedValue(null);

    await expect(service.create(dto, missionaryUser)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(needsRepository.create).not.toHaveBeenCalled();
  });
});

describe('MissionFieldNeedsService.createBatch', () => {
  let service: MissionFieldNeedsService;
  let needsRepository: { create: jest.Mock; save: jest.Mock };
  let postingsRepository: {
    findOne: jest.Mock<
      Promise<MissionaryPosting | null>,
      [FindOneOptions<MissionaryPosting>]
    >;
  };

  const missionaryUser: AuthenticatedUser = {
    id: 'user-1',
    email: 'missionary@example.com',
    missionaryId: 'missionary-1',
    permissions: ['mission_field_needs.create'],
    roleNames: ['Missionary'],
  };

  const batchDto = {
    missionFieldId: 'field-1',
    needs: [
      {
        type: MissionFieldNeedType.WATER,
        description: 'Water well',
        cost: 3000,
        attachmentUrls: ['https://example.com/well.jpg'],
      },
      {
        type: MissionFieldNeedType.BUILDING,
        description: 'Church hall',
        cost: 7000,
        targetAmount: 10000,
        attachmentUrls: ['https://example.com/hall.jpg'],
      },
    ],
  };

  beforeEach(async () => {
    needsRepository = {
      create: jest.fn((value: unknown) => value),
      save: jest.fn((value: unknown) => Promise.resolve(value)),
    };
    postingsRepository = {
      findOne: jest.fn<
        Promise<MissionaryPosting | null>,
        [FindOneOptions<MissionaryPosting>]
      >(),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        MissionFieldNeedsService,
        {
          provide: getRepositoryToken(MissionFieldNeed),
          useValue: needsRepository,
        },
        {
          provide: getRepositoryToken(MissionaryPosting),
          useValue: postingsRepository,
        },
      ],
    }).compile();

    service = moduleRef.get(MissionFieldNeedsService);
  });

  it('creates all needs in one save and returns the summed total cost', async () => {
    postingsRepository.findOne.mockResolvedValue(
      Object.assign(new MissionaryPosting(), { id: 'posting-1' }),
    );

    const result = await service.createBatch(batchDto, missionaryUser);

    expect(needsRepository.save).toHaveBeenCalledTimes(1);
    type CreatedNeed = {
      missionFieldId: string;
      cost: number;
      targetAmount: number;
    };
    const created = (
      needsRepository.create.mock.calls as unknown as [CreatedNeed[]][]
    )[0][0];
    expect(created).toHaveLength(2);
    expect(created[0]).toMatchObject({
      missionFieldId: 'field-1',
      cost: 3000,
      targetAmount: 3000,
    });
    expect(created[1]).toMatchObject({
      missionFieldId: 'field-1',
      cost: 7000,
      targetAmount: 10000,
    });
    expect(result.totalCost).toBe(10000);
    expect(result.needs).toHaveLength(2);
  });

  it('rejects batch submission without an active assignment', async () => {
    postingsRepository.findOne.mockResolvedValue(null);

    await expect(
      service.createBatch(batchDto, missionaryUser),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(needsRepository.save).not.toHaveBeenCalled();
  });
});

describe('MissionFieldNeedsService.findAllForMissionFieldPublic', () => {
  let service: MissionFieldNeedsService;
  let needsRepository: { find: jest.Mock };
  let postingsRepository: {
    findOne: jest.Mock<
      Promise<MissionaryPosting | null>,
      [FindOneOptions<MissionaryPosting>]
    >;
  };

  const missionaryUser: AuthenticatedUser = {
    id: 'user-1',
    email: 'missionary@example.com',
    missionaryId: 'missionary-1',
    permissions: ['mission_field_needs.create'],
    roleNames: ['Missionary'],
  };

  beforeEach(async () => {
    needsRepository = { find: jest.fn().mockResolvedValue([]) };
    postingsRepository = {
      findOne: jest.fn<
        Promise<MissionaryPosting | null>,
        [FindOneOptions<MissionaryPosting>]
      >(),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        MissionFieldNeedsService,
        {
          provide: getRepositoryToken(MissionFieldNeed),
          useValue: needsRepository,
        },
        {
          provide: getRepositoryToken(MissionaryPosting),
          useValue: postingsRepository,
        },
      ],
    }).compile();

    service = moduleRef.get(MissionFieldNeedsService);
  });

  const lastFindWhere = (): Record<string, unknown> => {
    const calls = needsRepository.find.mock.calls as unknown as [
      { where: Record<string, unknown> },
    ][];
    return calls[0][0].where;
  };

  it('returns all needs for a missionary assigned to the field', async () => {
    postingsRepository.findOne.mockResolvedValue(
      Object.assign(new MissionaryPosting(), { id: 'posting-1' }),
    );

    await service.findAllForMissionFieldPublic('field-1', missionaryUser);

    expect(lastFindWhere()).toEqual({ missionFieldId: 'field-1' });
  });

  it('returns all needs for users with the admin read permission', async () => {
    const adminUser: AuthenticatedUser = {
      ...missionaryUser,
      missionaryId: null,
      permissions: ['mission_field_needs.read_admin'],
      roleNames: ['Super administrator'],
    };

    await service.findAllForMissionFieldPublic('field-1', adminUser);

    expect(postingsRepository.findOne).not.toHaveBeenCalled();
    expect(lastFindWhere()).toEqual({ missionFieldId: 'field-1' });
  });

  it('returns only verified needs for other users', async () => {
    const supporterUser: AuthenticatedUser = {
      ...missionaryUser,
      missionaryId: null,
      permissions: [],
      roleNames: ['Supporter'],
    };
    postingsRepository.findOne.mockResolvedValue(null);

    await service.findAllForMissionFieldPublic('field-1', supporterUser);

    const filter = lastFindWhere();
    expect(filter.missionFieldId).toBe('field-1');
    expect(filter.verificationStatus).toBe('verified');
  });
});
