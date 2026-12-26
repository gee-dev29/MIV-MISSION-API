import {
  DEFAULT_ROLE_PERMISSIONS,
  PermissionCode,
  ROUTE_PERMISSIONS,
} from './permission-catalog';

describe('route permission catalog', () => {
  it('assigns one permission code to each route', () => {
    const codes = ROUTE_PERMISSIONS.map(({ code }) => code);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it('contains no duplicate HTTP method and path pairs', () => {
    const routes = ROUTE_PERMISSIONS.map(
      ({ method, path }) => `${method} ${path}`,
    );
    expect(new Set(routes).size).toBe(routes.length);
  });

  it('catalogs the dedicated missionary field assignment route', () => {
    expect(
      ROUTE_PERMISSIONS.find(
        ({ code }) => code === PermissionCode.MISSIONARIES_ASSIGN_FIELD,
      ),
    ).toMatchObject({
      method: 'PATCH',
      path: '/missionaries/:id/assign',
    });
  });

  it('catalogs newsletter publishing under a missionary profile', () => {
    expect(
      ROUTE_PERMISSIONS.find(
        ({ code }) => code === PermissionCode.MISSION_FIELD_NEWSLETTERS_CREATE,
      ),
    ).toMatchObject({
      method: 'POST',
      path: '/missionaries/:missionaryId/newsletters',
    });
  });

  it('only grants permissions present in the route catalog', () => {
    const catalogCodes = new Set(ROUTE_PERMISSIONS.map(({ code }) => code));
    for (const permission of Object.values(DEFAULT_ROLE_PERMISSIONS).flat()) {
      expect(catalogCodes.has(permission)).toBe(true);
    }
    expect(DEFAULT_ROLE_PERMISSIONS['Super administrator']).toEqual(
      Object.values(PermissionCode).filter(
        (code) => code !== PermissionCode.MISSION_FIELD_NEEDS_CREATE,
      ),
    );
    expect(DEFAULT_ROLE_PERMISSIONS.Missionary).toContain(
      PermissionCode.MISSION_FIELD_NEEDS_CREATE,
    );
    expect(DEFAULT_ROLE_PERMISSIONS.Missionary).toContain(
      PermissionCode.FAMILY_MEMBERS_CREATE,
    );
    expect(DEFAULT_ROLE_PERMISSIONS.Missionary).toContain(
      PermissionCode.MISSION_FIELD_NEWSLETTERS_CREATE,
    );
    expect(DEFAULT_ROLE_PERMISSIONS.Missionary).toContain(
      PermissionCode.UPLOADS_CREATE,
    );
    expect(DEFAULT_ROLE_PERMISSIONS['Super administrator']).toContain(
      PermissionCode.MISSION_FIELD_NEWSLETTERS_CREATE,
    );
    expect(DEFAULT_ROLE_PERMISSIONS['Mission field manager']).not.toContain(
      PermissionCode.MISSION_FIELD_NEEDS_CREATE,
    );
    expect(DEFAULT_ROLE_PERMISSIONS['Super administrator']).toContain(
      PermissionCode.MISSIONARIES_ASSIGN_FIELD,
    );
    expect(DEFAULT_ROLE_PERMISSIONS['Mission field manager']).not.toContain(
      PermissionCode.MISSIONARIES_ASSIGN_FIELD,
    );
  });
});
