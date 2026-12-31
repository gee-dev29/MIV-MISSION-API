import { GUARDS_METADATA } from '@nestjs/common/constants';
import { FamilyMembersController } from '../../family-members/family-members.controller';
import { MissionFieldNeedsController } from '../../mission-field-needs/mission-field-needs.controller';
import { MissionFieldsController } from '../../mission-fields/mission-fields.controller';
import { MissionariesController } from '../../missionaries/missionaries.controller';
import { JwtAuthGuard } from './jwt-auth.guard';

const guardsFor = (handler: object): unknown[] => {
  const metadata: unknown = Reflect.getMetadata(GUARDS_METADATA, handler);
  return Array.isArray(metadata) ? metadata : [];
};

const handlerFor = (controller: object, method: string): object => {
  const descriptor = Object.getOwnPropertyDescriptor(controller, method);
  const handler: unknown = descriptor?.value;
  if (typeof handler !== 'function') {
    throw new Error(`Controller method ${method} was not found`);
  }
  return handler;
};

describe('mission data read route authentication', () => {
  it('requires a JWT for mission need, missionary, and family reads', () => {
    const handlers: [object, string][] = [
      [MissionFieldsController.prototype, 'findMissionaryHistory'],
      [MissionFieldNeedsController.prototype, 'findAllForMissionFieldPublic'],
      [MissionFieldNeedsController.prototype, 'findOnePublic'],
      [MissionariesController.prototype, 'findAll'],
      [MissionariesController.prototype, 'findOne'],
      [FamilyMembersController.prototype, 'findAllForMissionary'],
    ];

    for (const [controller, method] of handlers) {
      expect(guardsFor(handlerFor(controller, method))).toContain(JwtAuthGuard);
    }
  });

  it('keeps the mission field list and detail public', () => {
    const publicHandlers: [object, string][] = [
      [MissionFieldsController.prototype, 'findAllPublic'],
      [MissionFieldsController.prototype, 'findOnePublic'],
    ];
    for (const [controller, method] of publicHandlers) {
      expect(guardsFor(handlerFor(controller, method))).not.toContain(
        JwtAuthGuard,
      );
    }
  });

  it('requires a JWT for admin-driven missionary onboarding', () => {
    expect(
      guardsFor(handlerFor(MissionariesController.prototype, 'signup')),
    ).toContain(JwtAuthGuard);
  });
});
