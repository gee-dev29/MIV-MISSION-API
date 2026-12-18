import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveMissionaryCreatePermission1797310000000 implements MigrationInterface {
  name = 'RemoveMissionaryCreatePermission1797310000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "role_permissions" WHERE "permissionId" = (SELECT "id" FROM "permissions" WHERE "code" = 'missionaries.create')`,
    );
    await queryRunner.query(
      `DELETE FROM "permissions" WHERE "code" = 'missionaries.create'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `INSERT INTO "permissions" ("code", "method", "path", "description") VALUES ('missionaries.create', 'POST', '/missionaries', 'Create a missionary record') ON CONFLICT ("code") DO NOTHING`,
    );
    await queryRunner.query(
      `INSERT INTO "role_permissions" ("roleId", "permissionId") SELECT role."id", permission."id" FROM "roles" role CROSS JOIN "permissions" permission WHERE role."name" IN ('Super administrator', 'Mission field manager') AND permission."code" = 'missionaries.create' ON CONFLICT DO NOTHING`,
    );
  }
}
