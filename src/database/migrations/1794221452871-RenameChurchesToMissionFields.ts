import { MigrationInterface, QueryRunner } from 'typeorm';

export class RenameChurchesToMissionFields1794221452871 implements MigrationInterface {
  name = 'RenameChurchesToMissionFields1794221452871';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "church_needs" RENAME TO "mission_field_needs"`,
    );
    await queryRunner.query(
      `ALTER TABLE "churches" RENAME TO "mission_fields"`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."churches_status_enum" RENAME TO "mission_fields_status_enum"`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."churches_verificationstatus_enum" RENAME TO "mission_fields_verificationstatus_enum"`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."church_needs_type_enum" RENAME TO "mission_field_needs_type_enum"`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."church_needs_status_enum" RENAME TO "mission_field_needs_status_enum"`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."church_needs_verificationstatus_enum" RENAME TO "mission_field_needs_verificationstatus_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "missionaries" RENAME COLUMN "churchId" TO "missionFieldId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "donations" RENAME COLUMN "churchId" TO "missionFieldId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "donations" RENAME COLUMN "needId" TO "missionFieldNeedId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "mission_field_needs" RENAME COLUMN "churchId" TO "missionFieldId"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "mission_field_needs" RENAME COLUMN "missionFieldId" TO "churchId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "donations" RENAME COLUMN "missionFieldNeedId" TO "needId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "donations" RENAME COLUMN "missionFieldId" TO "churchId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "missionaries" RENAME COLUMN "missionFieldId" TO "churchId"`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."mission_field_needs_verificationstatus_enum" RENAME TO "church_needs_verificationstatus_enum"`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."mission_field_needs_status_enum" RENAME TO "church_needs_status_enum"`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."mission_field_needs_type_enum" RENAME TO "church_needs_type_enum"`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."mission_fields_verificationstatus_enum" RENAME TO "churches_verificationstatus_enum"`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."mission_fields_status_enum" RENAME TO "churches_status_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "mission_fields" RENAME TO "churches"`,
    );
    await queryRunner.query(
      `ALTER TABLE "mission_field_needs" RENAME TO "church_needs"`,
    );
  }
}
