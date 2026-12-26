import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddMediaFieldsAndUploadPermissions1797400000000 implements MigrationInterface {
  name = 'AddMediaFieldsAndUploadPermissions1797400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "photoUrl" character varying(2048)`,
    );
    await queryRunner.query(
      `ALTER TABLE "mission_field_newsletters" ADD COLUMN IF NOT EXISTS "coverImageUrl" character varying(2048)`,
    );
    await queryRunner.query(
      `ALTER TABLE "mission_field_needs" ADD COLUMN IF NOT EXISTS "attachmentUrls" jsonb`,
    );
    await queryRunner.query(
      `UPDATE "permissions" SET "description" = 'Upload an image or video for a mission record' WHERE "code" = 'uploads.create'`,
    );
    await queryRunner.query(
      `INSERT INTO "role_permissions" ("roleId", "permissionId") SELECT role."id", permission."id" FROM "roles" role CROSS JOIN "permissions" permission WHERE role."name" = 'Missionary' AND permission."code" = 'uploads.create' ON CONFLICT DO NOTHING`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "role_permissions" WHERE "permissionId" = (SELECT "id" FROM "permissions" WHERE "code" = 'uploads.create') AND "roleId" = (SELECT "id" FROM "roles" WHERE "name" = 'Missionary')`,
    );
    await queryRunner.query(
      `UPDATE "permissions" SET "description" = 'Upload an image for a mission record' WHERE "code" = 'uploads.create'`,
    );
    await queryRunner.query(
      `ALTER TABLE "mission_field_needs" DROP COLUMN IF EXISTS "attachmentUrls"`,
    );
    await queryRunner.query(
      `ALTER TABLE "mission_field_newsletters" DROP COLUMN IF EXISTS "coverImageUrl"`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" DROP COLUMN IF EXISTS "photoUrl"`,
    );
  }
}
