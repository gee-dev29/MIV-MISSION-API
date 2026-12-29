import { MigrationInterface, QueryRunner } from 'typeorm';

export class GrantMissionaryFamilyMemberUpdateDelete1797460000000 implements MigrationInterface {
  name = 'GrantMissionaryFamilyMemberUpdateDelete1797460000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `INSERT INTO "role_permissions" ("roleId", "permissionId") SELECT role."id", permission."id" FROM "roles" role CROSS JOIN "permissions" permission WHERE role."name" = 'Missionary' AND permission."code" IN ('family_members.update', 'family_members.delete') ON CONFLICT DO NOTHING`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "role_permissions" WHERE "roleId" = (SELECT "id" FROM "roles" WHERE "name" = 'Missionary') AND "permissionId" IN (SELECT "id" FROM "permissions" WHERE "code" IN ('family_members.update', 'family_members.delete'))`,
    );
  }
}
