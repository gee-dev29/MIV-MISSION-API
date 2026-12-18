export const LEGACY_ROUTE_PERMISSIONS = [
  ['users.read', 'GET', '/users', 'List user accounts'],
  ['users.create', 'POST', '/users', 'Create a user account'],
  ['users.update', 'PATCH', '/users/:id', 'Update a user account'],
  ['users.deactivate', 'DELETE', '/users/:id', 'Deactivate a user account'],
  ['roles.read', 'GET', '/roles', 'List roles and their permissions'],
  ['roles.create', 'POST', '/roles', 'Create a role'],
  ['roles.update', 'PATCH', '/roles/:id', 'Update a role'],
  [
    'roles.assign_permissions',
    'PATCH',
    '/roles/:id/permissions',
    'Assign permissions to a role',
  ],
  ['roles.delete', 'DELETE', '/roles/:id', 'Delete a custom role'],
  [
    'permissions.read',
    'GET',
    '/permissions',
    'List the route permission catalog',
  ],
  [
    'mission_fields.read_admin',
    'GET',
    '/mission-fields/admin/all',
    'List mission fields for administration',
  ],
  [
    'mission_fields.read_admin',
    'GET',
    '/mission-fields/admin/:id',
    'View a mission field for administration',
  ],
  [
    'mission_fields.create',
    'POST',
    '/mission-fields',
    'Create a mission field',
  ],
  [
    'mission_fields.update',
    'PATCH',
    '/mission-fields/:id',
    'Update a mission field',
  ],
  [
    'mission_fields.verify',
    'PATCH',
    '/mission-fields/:id/verify',
    'Verify or reject a mission field',
  ],
  [
    'mission_fields.delete',
    'DELETE',
    '/mission-fields/:id',
    'Delete a mission field',
  ],
  [
    'mission_field_needs.read_admin',
    'GET',
    '/mission-fields/:missionFieldId/needs/admin',
    'List mission field needs for administration',
  ],
  [
    'mission_field_needs.create',
    'POST',
    '/mission-field-needs',
    'Create a mission field need',
  ],
  [
    'mission_field_needs.update',
    'PATCH',
    '/mission-field-needs/:id',
    'Update a mission field need',
  ],
  [
    'mission_field_needs.verify',
    'PATCH',
    '/mission-field-needs/:id/verify',
    'Verify or reject a mission field need',
  ],
  [
    'mission_field_needs.delete',
    'DELETE',
    '/mission-field-needs/:id',
    'Delete a mission field need',
  ],
  [
    'missionaries.create',
    'POST',
    '/missionaries',
    'Create a missionary record',
  ],
  [
    'missionaries.update',
    'PATCH',
    '/missionaries/:id',
    'Update a missionary record',
  ],
  [
    'missionaries.delete',
    'DELETE',
    '/missionaries/:id',
    'Delete a missionary record',
  ],
  [
    'family_members.create',
    'POST',
    '/family-members',
    'Create a family member record',
  ],
  [
    'family_members.update',
    'PATCH',
    '/family-members/:id',
    'Update a family member record',
  ],
  [
    'family_members.delete',
    'DELETE',
    '/family-members/:id',
    'Delete a family member record',
  ],
  [
    'uploads.create',
    'POST',
    '/uploads/image',
    'Upload an image for a mission record',
  ],
  ['donations.read', 'GET', '/donations', 'List donations'],
  ['reports.read', 'GET', '/reports/overview', 'View the report overview'],
  [
    'reports.read',
    'GET',
    '/reports/mission-fields/:id/summary',
    'View a mission field report summary',
  ],
  [
    'reports.read',
    'GET',
    '/reports/mission-fields/:id/trends',
    'View mission field report trends',
  ],
] as const;

export const LEGACY_DEFAULT_ROLE_PERMISSIONS: Record<string, string[]> = {
  super_admin: LEGACY_ROUTE_PERMISSIONS.map(([code]) => code).filter(
    (code, index, codes) => codes.indexOf(code) === index,
  ),
  field_manager: [
    'mission_fields.read_admin',
    'mission_fields.create',
    'mission_fields.update',
    'mission_field_needs.read_admin',
    'mission_field_needs.create',
    'mission_field_needs.update',
    'missionaries.create',
    'missionaries.update',
    'family_members.create',
    'family_members.update',
    'uploads.create',
  ],
  verifier: [
    'mission_fields.read_admin',
    'mission_fields.verify',
    'mission_field_needs.read_admin',
    'mission_field_needs.verify',
  ],
  finance_manager: ['donations.read', 'reports.read'],
  missionary: [],
  family_member: [],
};

export const LEGACY_DEFAULT_ROLES = [
  {
    code: 'super_admin',
    name: 'Super administrator',
    description: 'Full access to all administrative routes.',
  },
  {
    code: 'field_manager',
    name: 'Mission field manager',
    description:
      'Manage mission field, need, missionary, and family records without verification or deletion rights.',
  },
  {
    code: 'verifier',
    name: 'Verifier',
    description: 'Review and verify mission fields and their needs.',
  },
  {
    code: 'finance_manager',
    name: 'Finance manager',
    description: 'View donations and reports.',
  },
  {
    code: 'missionary',
    name: 'Missionary',
    description:
      'Missionary account role; no private routes are currently assigned.',
  },
  {
    code: 'family_member',
    name: 'Family member',
    description:
      'Family member account role; no private routes are currently assigned.',
  },
] as const;
