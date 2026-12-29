import { MigrationInterface, QueryRunner } from 'typeorm';

export class RestoreMissionaryCreatePermission1797450000000 implements MigrationInterface {
  name = 'RestoreMissionaryCreatePermission1797450000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `INSERT INTO "permissions" ("code", "method", "path", "description") VALUES ('missionaries.create', 'POST', '/missionaries', 'Onboard a missionary (creates profile and login account)') ON CONFLICT ("code") DO NOTHING`,
    );
    await queryRunner.query(
      `INSERT INTO "role_permissions" ("roleId", "permissionId") SELECT role."id", permission."id" FROM "roles" role CROSS JOIN "permissions" permission WHERE role."name" = 'Super administrator' AND permission."code" = 'missionaries.create' ON CONFLICT DO NOTHING`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "role_permissions" WHERE "permissionId" = (SELECT "id" FROM "permissions" WHERE "code" = 'missionaries.create') AND "roleId" = (SELECT "id" FROM "roles" WHERE "name" = 'Super administrator')`,
    );
    await queryRunner.query(
      `DELETE FROM "permissions" WHERE "code" = 'missionaries.create'`,
    );
  }
}
