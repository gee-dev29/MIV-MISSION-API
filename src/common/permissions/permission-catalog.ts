export const PermissionCode = {
  USERS_READ: 'users.read',
  USERS_CREATE: 'users.create',
  USERS_UPDATE: 'users.update',
  USERS_DEACTIVATE: 'users.deactivate',
  ROLES_READ: 'roles.read',
  ROLES_CREATE: 'roles.create',
  ROLES_UPDATE: 'roles.update',
  ROLES_ASSIGN_PERMISSIONS: 'roles.assign_permissions',
  ROLES_DELETE: 'roles.delete',
  PERMISSIONS_READ: 'permissions.read',
  MISSION_FIELDS_LIST_ADMIN: 'mission_fields.list_admin',
  MISSION_FIELDS_VIEW_ADMIN: 'mission_fields.view_admin',
  MISSION_FIELDS_CREATE: 'mission_fields.create',
  MISSION_FIELDS_UPDATE: 'mission_fields.update',
  MISSION_FIELDS_VERIFY: 'mission_fields.verify',
  MISSION_FIELDS_DELETE: 'mission_fields.delete',
  MISSION_FIELD_NEEDS_READ_ADMIN: 'mission_field_needs.read_admin',
  MISSION_FIELD_NEEDS_CREATE: 'mission_field_needs.create',
  MISSION_FIELD_NEEDS_UPDATE: 'mission_field_needs.update',
  MISSION_FIELD_NEEDS_VERIFY: 'mission_field_needs.verify',
  MISSION_FIELD_NEEDS_DELETE: 'mission_field_needs.delete',
  MISSIONARIES_UPDATE: 'missionaries.update',
  MISSIONARIES_ASSIGN_FIELD: 'missionaries.assign_field',
  MISSIONARIES_DELETE: 'missionaries.delete',
  MISSION_FIELD_NEWSLETTERS_CREATE: 'mission_field_newsletters.create',
  FAMILY_MEMBERS_CREATE: 'family_members.create',
  FAMILY_MEMBERS_UPDATE: 'family_members.update',
  FAMILY_MEMBERS_DELETE: 'family_members.delete',
  UPLOADS_CREATE: 'uploads.create',
  DONATIONS_READ: 'donations.read',
  PAID_SUBSCRIPTIONS_READ: 'paid_subscriptions.read',
  NEWSLETTER_SUBSCRIPTIONS_READ: 'newsletter_subscriptions.read',
  REPORTS_OVERVIEW: 'reports.overview',
  REPORTS_MISSION_FIELD_SUMMARY: 'reports.mission_field_summary',
  REPORTS_MISSION_FIELD_TRENDS: 'reports.mission_field_trends',
} as const;

export type PermissionCode =
  (typeof PermissionCode)[keyof typeof PermissionCode];

export interface RoutePermission {
  code: PermissionCode;
  method: string;
  path: string;
  description: string;
}

export const ROUTE_PERMISSIONS: readonly RoutePermission[] = [
  {
    code: PermissionCode.USERS_READ,
    method: 'GET',
    path: '/users',
    description: 'List user accounts',
  },
  {
    code: PermissionCode.USERS_CREATE,
    method: 'POST',
    path: '/users',
    description: 'Create a user account',
  },
  {
    code: PermissionCode.USERS_UPDATE,
    method: 'PATCH',
    path: '/users/:id',
    description: 'Update a user account',
  },
  {
    code: PermissionCode.USERS_DEACTIVATE,
    method: 'DELETE',
    path: '/users/:id',
    description: 'Deactivate a user account',
  },
  {
    code: PermissionCode.ROLES_READ,
    method: 'GET',
    path: '/roles',
    description: 'List roles and their permissions',
  },
  {
    code: PermissionCode.ROLES_CREATE,
    method: 'POST',
    path: '/roles',
    description: 'Create a role',
  },
  {
    code: PermissionCode.ROLES_UPDATE,
    method: 'PATCH',
    path: '/roles/:id',
    description: 'Update a role',
  },
  {
    code: PermissionCode.ROLES_ASSIGN_PERMISSIONS,
    method: 'PATCH',
    path: '/roles/:id/permissions',
    description: 'Assign permissions to a role',
  },
  {
    code: PermissionCode.ROLES_DELETE,
    method: 'DELETE',
    path: '/roles/:id',
    description: 'Delete a custom role',
  },
  {
    code: PermissionCode.PERMISSIONS_READ,
    method: 'GET',
    path: '/permissions',
    description: 'List the route permission catalog',
  },
  {
    code: PermissionCode.MISSION_FIELDS_LIST_ADMIN,
    method: 'GET',
    path: '/mission-fields/admin/all',
    description: 'List mission fields for administration',
  },
  {
    code: PermissionCode.MISSION_FIELDS_VIEW_ADMIN,
    method: 'GET',
    path: '/mission-fields/admin/:id',
    description: 'View a mission field for administration',
  },
  {
    code: PermissionCode.MISSION_FIELDS_CREATE,
    method: 'POST',
    path: '/mission-fields',
    description: 'Create a mission field',
  },
  {
    code: PermissionCode.MISSION_FIELDS_UPDATE,
    method: 'PATCH',
    path: '/mission-fields/:id',
    description: 'Update a mission field',
  },
  {
    code: PermissionCode.MISSION_FIELDS_VERIFY,
    method: 'PATCH',
    path: '/mission-fields/:id/verify',
    description: 'Verify or reject a mission field',
  },
  {
    code: PermissionCode.MISSION_FIELDS_DELETE,
    method: 'DELETE',
    path: '/mission-fields/:id',
    description: 'Delete a mission field',
  },
  {
    code: PermissionCode.MISSION_FIELD_NEEDS_READ_ADMIN,
    method: 'GET',
    path: '/mission-fields/:missionFieldId/needs/admin',
    description: 'List mission field needs for administration',
  },
  {
    code: PermissionCode.MISSION_FIELD_NEEDS_CREATE,
    method: 'POST',
    path: '/mission-field-needs',
    description:
      'Submit a mission field need as the missionary assigned to that field',
  },
  {
    code: PermissionCode.MISSION_FIELD_NEEDS_UPDATE,
    method: 'PATCH',
    path: '/mission-field-needs/:id',
    description: 'Update a mission field need',
  },
  {
    code: PermissionCode.MISSION_FIELD_NEEDS_VERIFY,
    method: 'PATCH',
    path: '/mission-field-needs/:id/verify',
    description: 'Verify or reject a mission field need',
  },
  {
    code: PermissionCode.MISSION_FIELD_NEEDS_DELETE,
    method: 'DELETE',
    path: '/mission-field-needs/:id',
    description: 'Delete a mission field need',
  },
  {
    code: PermissionCode.MISSIONARIES_UPDATE,
    method: 'PATCH',
    path: '/missionaries/:id',
    description: 'Update a missionary record',
  },
  {
    code: PermissionCode.MISSIONARIES_ASSIGN_FIELD,
    method: 'PATCH',
    path: '/missionaries/:id/assign',
    description: 'Assign a mission field to a missionary',
  },
  {
    code: PermissionCode.MISSIONARIES_DELETE,
    method: 'DELETE',
    path: '/missionaries/:id',
    description: 'Delete a missionary record',
  },
  {
    code: PermissionCode.FAMILY_MEMBERS_CREATE,
    method: 'POST',
    path: '/family-members',
    description: 'Create a family member record',
  },
  {
    code: PermissionCode.FAMILY_MEMBERS_UPDATE,
    method: 'PATCH',
    path: '/family-members/:id',
    description: 'Update a family member record',
  },
  {
    code: PermissionCode.FAMILY_MEMBERS_DELETE,
    method: 'DELETE',
    path: '/family-members/:id',
    description: 'Delete a family member record',
  },
  {
    code: PermissionCode.UPLOADS_CREATE,
    method: 'POST',
    path: '/uploads/image',
    description: 'Upload an image or video for a mission record',
  },
  {
    code: PermissionCode.DONATIONS_READ,
    method: 'GET',
    path: '/donations',
    description: 'List donations',
  },
  {
    code: PermissionCode.PAID_SUBSCRIPTIONS_READ,
    method: 'GET',
    path: '/paid-subscriptions',
    description: 'List paid supporter subscriptions',
  },
  {
    code: PermissionCode.NEWSLETTER_SUBSCRIPTIONS_READ,
    method: 'GET',
    path: '/newsletter-subscriptions/mission-fields/:missionFieldId',
    description: 'List active newsletter subscribers for a mission field',
  },
  {
    code: PermissionCode.MISSION_FIELD_NEWSLETTERS_CREATE,
    method: 'POST',
    path: '/missionaries/:missionaryId/newsletters',
    description:
      'Create and email a newsletter to the assigned missionary’s field subscribers',
  },
  {
    code: PermissionCode.REPORTS_OVERVIEW,
    method: 'GET',
    path: '/reports/overview',
    description: 'View the report overview',
  },
  {
    code: PermissionCode.REPORTS_MISSION_FIELD_SUMMARY,
    method: 'GET',
    path: '/reports/mission-fields/:id/summary',
    description: 'View a mission field report summary',
  },
  {
    code: PermissionCode.REPORTS_MISSION_FIELD_TRENDS,
    method: 'GET',
    path: '/reports/mission-fields/:id/trends',
    description: 'View mission field report trends',
  },
];

export const DEFAULT_ROLE_PERMISSIONS: Record<string, PermissionCode[]> = {
  'Super administrator': Object.values(PermissionCode).filter(
    (code) => code !== PermissionCode.MISSION_FIELD_NEEDS_CREATE,
  ),
  'Mission field manager': [
    PermissionCode.MISSION_FIELDS_LIST_ADMIN,
    PermissionCode.MISSION_FIELDS_VIEW_ADMIN,
    PermissionCode.MISSION_FIELDS_CREATE,
    PermissionCode.MISSION_FIELDS_UPDATE,
    PermissionCode.MISSION_FIELD_NEEDS_READ_ADMIN,
    PermissionCode.MISSION_FIELD_NEEDS_UPDATE,
    PermissionCode.MISSIONARIES_UPDATE,
    PermissionCode.FAMILY_MEMBERS_CREATE,
    PermissionCode.FAMILY_MEMBERS_UPDATE,
    PermissionCode.UPLOADS_CREATE,
  ],
  Verifier: [
    PermissionCode.MISSION_FIELDS_LIST_ADMIN,
    PermissionCode.MISSION_FIELDS_VIEW_ADMIN,
    PermissionCode.MISSION_FIELDS_VERIFY,
    PermissionCode.MISSION_FIELD_NEEDS_READ_ADMIN,
    PermissionCode.MISSION_FIELD_NEEDS_VERIFY,
  ],
  'Finance manager': [
    PermissionCode.DONATIONS_READ,
    PermissionCode.PAID_SUBSCRIPTIONS_READ,
    PermissionCode.REPORTS_OVERVIEW,
    PermissionCode.REPORTS_MISSION_FIELD_SUMMARY,
    PermissionCode.REPORTS_MISSION_FIELD_TRENDS,
  ],
  Missionary: [
    PermissionCode.MISSION_FIELD_NEEDS_CREATE,
    PermissionCode.FAMILY_MEMBERS_CREATE,
    PermissionCode.MISSION_FIELD_NEWSLETTERS_CREATE,
    PermissionCode.UPLOADS_CREATE,
  ],
  'Family member': [],
};
