import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddMissionaryFieldAssignmentPermission1797340000000 implements MigrationInterface {
  name = 'AddMissionaryFieldAssignmentPermission1797340000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `INSERT INTO "permissions" ("code", "method", "path", "description") VALUES ('missionaries.assign_field', 'PATCH', '/missionaries/:id/assign', 'Assign a mission field to a missionary') ON CONFLICT ("code") DO UPDATE SET "method" = EXCLUDED."method", "path" = EXCLUDED."path", "description" = EXCLUDED."description"`,
    );
    await queryRunner.query(
      `INSERT INTO "role_permissions" ("roleId", "permissionId") SELECT role."id", permission."id" FROM "roles" role CROSS JOIN "permissions" permission WHERE role."name" = 'Super administrator' AND permission."code" = 'missionaries.assign_field' ON CONFLICT DO NOTHING`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "role_permissions" WHERE "permissionId" = (SELECT "id" FROM "permissions" WHERE "code" = 'missionaries.assign_field')`,
    );
    await queryRunner.query(
      `DELETE FROM "permissions" WHERE "code" = 'missionaries.assign_field'`,
    );
  }
}
