import { MigrationInterface, QueryRunner } from 'typeorm';

export class GrantMissionaryNeedUpdate1797470000000 implements MigrationInterface {
  name = 'GrantMissionaryNeedUpdate1797470000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `INSERT INTO "role_permissions" ("roleId", "permissionId") SELECT role."id", permission."id" FROM "roles" role CROSS JOIN "permissions" permission WHERE role."name" = 'Missionary' AND permission."code" = 'mission_field_needs.update' ON CONFLICT DO NOTHING`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "role_permissions" WHERE "roleId" = (SELECT "id" FROM "roles" WHERE "name" = 'Missionary') AND "permissionId" = (SELECT "id" FROM "permissions" WHERE "code" = 'mission_field_needs.update')`,
    );
  }
}
