import { MigrationInterface, QueryRunner } from 'typeorm';
import { ROUTE_PERMISSIONS } from '../../common/permissions/permission-catalog';

const PERMISSION_REPLACEMENTS: Record<string, string[]> = {
  'mission_fields.read_admin': [
    'mission_fields.list_admin',
    'mission_fields.view_admin',
  ],
  'reports.read': [
    'reports.overview',
    'reports.mission_field_summary',
    'reports.mission_field_trends',
  ],
};

const LEGACY_PERMISSIONS = [
  {
    code: 'mission_fields.read_admin',
    method: 'GET',
    path: '/mission-fields/admin/all',
    description: 'Read mission fields for administration',
  },
  {
    code: 'reports.read',
    method: 'GET',
    path: '/reports/overview',
    description: 'View reports',
  },
];

export class SplitRoutePermissions1794221452874 implements MigrationInterface {
  name = 'SplitRoutePermissions1794221452874';

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const permission of ROUTE_PERMISSIONS) {
      await queryRunner.query(
        `INSERT INTO "permissions" ("code", "method", "path", "description") VALUES ($1, $2, $3, $4) ON CONFLICT ("code") DO UPDATE SET "method" = EXCLUDED."method", "path" = EXCLUDED."path", "description" = EXCLUDED."description"`,
        [
          permission.code,
          permission.method,
          permission.path,
          permission.description,
        ],
      );
    }

    for (const [legacyCode, replacementCodes] of Object.entries(
      PERMISSION_REPLACEMENTS,
    )) {
      for (const replacementCode of replacementCodes) {
        await queryRunner.query(
          `INSERT INTO "role_permissions" ("roleId", "permissionId") SELECT grants."roleId", replacement.id FROM "role_permissions" grants INNER JOIN "permissions" legacy ON legacy.id = grants."permissionId" CROSS JOIN "permissions" replacement WHERE legacy."code" = $1 AND replacement."code" = $2 ON CONFLICT DO NOTHING`,
          [legacyCode, replacementCode],
        );
      }
      await queryRunner.query(
        `DELETE FROM "role_permissions" WHERE "permissionId" = (SELECT id FROM "permissions" WHERE "code" = $1)`,
        [legacyCode],
      );
      await queryRunner.query(`DELETE FROM "permissions" WHERE "code" = $1`, [
        legacyCode,
      ]);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const permission of LEGACY_PERMISSIONS) {
      await queryRunner.query(
        `INSERT INTO "permissions" ("code", "method", "path", "description") VALUES ($1, $2, $3, $4) ON CONFLICT ("code") DO NOTHING`,
        [
          permission.code,
          permission.method,
          permission.path,
          permission.description,
        ],
      );
    }

    for (const [legacyCode, replacementCodes] of Object.entries(
      PERMISSION_REPLACEMENTS,
    )) {
      for (const replacementCode of replacementCodes) {
        await queryRunner.query(
          `INSERT INTO "role_permissions" ("roleId", "permissionId") SELECT grants."roleId", legacy.id FROM "role_permissions" grants INNER JOIN "permissions" replacement ON replacement.id = grants."permissionId" CROSS JOIN "permissions" legacy WHERE replacement."code" = $1 AND legacy."code" = $2 ON CONFLICT DO NOTHING`,
          [replacementCode, legacyCode],
        );
        await queryRunner.query(
          `DELETE FROM "role_permissions" WHERE "permissionId" = (SELECT id FROM "permissions" WHERE "code" = $1)`,
          [replacementCode],
        );
        await queryRunner.query(`DELETE FROM "permissions" WHERE "code" = $1`, [
          replacementCode,
        ]);
      }
    }
  }
}
