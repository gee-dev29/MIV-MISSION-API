import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveRoleCodeAndDescription1797080000000 implements MigrationInterface {
  name = 'RemoveRoleCodeAndDescription1797080000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "roles" ADD CONSTRAINT "UQ_roles_name" UNIQUE ("name")`,
    );
    await queryRunner.query(
      `ALTER TABLE "roles" DROP CONSTRAINT "UQ_roles_code"`,
    );
    await queryRunner.query(`ALTER TABLE "roles" DROP COLUMN "code"`);
    await queryRunner.query(`ALTER TABLE "roles" DROP COLUMN "description"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "roles" ADD "code" character varying`);
    await queryRunner.query(`ALTER TABLE "roles" ADD "description" text`);
    await queryRunner.query(
      `UPDATE "roles" SET "code" = CASE "name" WHEN 'Super administrator' THEN 'super_admin' WHEN 'Mission field manager' THEN 'field_manager' WHEN 'Verifier' THEN 'verifier' WHEN 'Finance manager' THEN 'finance_manager' WHEN 'Missionary' THEN 'missionary' WHEN 'Family member' THEN 'family_member' ELSE 'custom_' || "id"::text END`,
    );
    await queryRunner.query(
      `UPDATE "roles" SET "description" = CASE "name" WHEN 'Super administrator' THEN 'Full access to all administrative routes.' WHEN 'Mission field manager' THEN 'Manage mission field, need, missionary, and family records without verification or deletion rights.' WHEN 'Verifier' THEN 'Review and verify mission fields and their needs.' WHEN 'Finance manager' THEN 'View donations and reports.' WHEN 'Missionary' THEN 'Missionary account role; no private routes are currently assigned.' WHEN 'Family member' THEN 'Family member account role; no private routes are currently assigned.' ELSE NULL END`,
    );
    await queryRunner.query(
      `ALTER TABLE "roles" ALTER COLUMN "code" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "roles" ADD CONSTRAINT "UQ_roles_code" UNIQUE ("code")`,
    );
    await queryRunner.query(
      `ALTER TABLE "roles" DROP CONSTRAINT "UQ_roles_name"`,
    );
  }
}
