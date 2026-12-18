import { MigrationInterface, QueryRunner } from 'typeorm';

export class GrantMissionaryFamilyMemberCreation1797320000000 implements MigrationInterface {
  name = 'GrantMissionaryFamilyMemberCreation1797320000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `INSERT INTO "role_permissions" ("roleId", "permissionId") SELECT role."id", permission."id" FROM "roles" role CROSS JOIN "permissions" permission WHERE role."name" = 'Missionary' AND permission."code" = 'family_members.create' ON CONFLICT DO NOTHING`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "role_permissions" WHERE "permissionId" = (SELECT "id" FROM "permissions" WHERE "code" = 'family_members.create') AND "roleId" = (SELECT "id" FROM "roles" WHERE "name" = 'Missionary')`,
    );
  }
}
