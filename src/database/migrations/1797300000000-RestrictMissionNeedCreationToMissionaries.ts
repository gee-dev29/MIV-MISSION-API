import { MigrationInterface, QueryRunner } from 'typeorm';

export class RestrictMissionNeedCreationToMissionaries1797300000000 implements MigrationInterface {
  name = 'RestrictMissionNeedCreationToMissionaries1797300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "permissions" SET "description" = 'Submit a mission field need as the missionary assigned to that field' WHERE "code" = 'mission_field_needs.create'`,
    );
    await queryRunner.query(
      `DELETE FROM "role_permissions" WHERE "permissionId" = (SELECT "id" FROM "permissions" WHERE "code" = 'mission_field_needs.create') AND "roleId" IN (SELECT "id" FROM "roles" WHERE "name" IN ('Super administrator', 'Mission field manager'))`,
    );
    await queryRunner.query(
      `INSERT INTO "role_permissions" ("roleId", "permissionId") SELECT role."id", permission."id" FROM "roles" role CROSS JOIN "permissions" permission WHERE role."name" = 'Missionary' AND permission."code" = 'mission_field_needs.create' ON CONFLICT DO NOTHING`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "role_permissions" WHERE "permissionId" = (SELECT "id" FROM "permissions" WHERE "code" = 'mission_field_needs.create') AND "roleId" = (SELECT "id" FROM "roles" WHERE "name" = 'Missionary')`,
    );
    await queryRunner.query(
      `INSERT INTO "role_permissions" ("roleId", "permissionId") SELECT role."id", permission."id" FROM "roles" role CROSS JOIN "permissions" permission WHERE role."name" IN ('Super administrator', 'Mission field manager') AND permission."code" = 'mission_field_needs.create' ON CONFLICT DO NOTHING`,
    );
    await queryRunner.query(
      `UPDATE "permissions" SET "description" = 'Create a mission field need' WHERE "code" = 'mission_field_needs.create'`,
    );
  }
}
