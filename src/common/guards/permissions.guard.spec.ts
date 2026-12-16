import 'reflect-metadata';
import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import { PermissionCode } from '../permissions/permission-catalog';
import { PermissionsGuard } from './permissions.guard';

function createContext(handler: () => void, permissions: string[]) {
  const context = {
    getHandler: () => handler,
    getClass: () => class TestController {},
    switchToHttp: () => ({
      getRequest: () => ({ user: { permissions } }),
    }),
  };
  return context as unknown as ExecutionContext;
}

describe('PermissionsGuard', () => {
  const reflector = new Reflector();
  const guard = new PermissionsGuard(reflector);

  it('allows an unannotated route', () => {
    const handler = () => undefined;
    expect(guard.canActivate(createContext(handler, []))).toBe(true);
  });

  it('allows a user with the required permission', () => {
    const handler = () => undefined;
    Reflect.defineMetadata(
      PERMISSIONS_KEY,
      [PermissionCode.USERS_READ],
      handler,
    );

    expect(
      guard.canActivate(createContext(handler, [PermissionCode.USERS_READ])),
    ).toBe(true);
  });

  it('denies access when a required permission is missing', () => {
    const handler = () => undefined;
    Reflect.defineMetadata(
      PERMISSIONS_KEY,
      [PermissionCode.USERS_READ, PermissionCode.USERS_UPDATE],
      handler,
    );

    expect(
      guard.canActivate(createContext(handler, [PermissionCode.USERS_READ])),
    ).toBe(false);
  });
});
