import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateMissionFieldNewsletters1797350000000 implements MigrationInterface {
  name = 'CreateMissionFieldNewsletters1797350000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "mission_field_newsletters" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "missionFieldId" uuid NOT NULL, "createdByUserId" uuid, "title" character varying(200) NOT NULL, "content" text NOT NULL, "recipientCount" integer NOT NULL DEFAULT 0, "sentCount" integer NOT NULL DEFAULT 0, "failedCount" integer NOT NULL DEFAULT 0, "sentAt" TIMESTAMP, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_mission_field_newsletters" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_mission_field_newsletters_field_created" ON "mission_field_newsletters" ("missionFieldId", "createdAt")`,
    );
    await queryRunner.query(
      `ALTER TABLE "mission_field_newsletters" ADD CONSTRAINT "FK_mission_field_newsletters_mission_field" FOREIGN KEY ("missionFieldId") REFERENCES "mission_fields"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "mission_field_newsletters" ADD CONSTRAINT "FK_mission_field_newsletters_author" FOREIGN KEY ("createdByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `INSERT INTO "permissions" ("code", "method", "path", "description") VALUES ('mission_field_newsletters.create', 'POST', '/mission-fields/:missionFieldId/newsletters', 'Create and email a newsletter to a mission field subscribers') ON CONFLICT ("code") DO UPDATE SET "method" = EXCLUDED."method", "path" = EXCLUDED."path", "description" = EXCLUDED."description"`,
    );
    await queryRunner.query(
      `INSERT INTO "role_permissions" ("roleId", "permissionId") SELECT role."id", permission."id" FROM "roles" role CROSS JOIN "permissions" permission WHERE role."name" IN ('Super administrator', 'Missionary') AND permission."code" = 'mission_field_newsletters.create' ON CONFLICT DO NOTHING`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "role_permissions" WHERE "permissionId" = (SELECT "id" FROM "permissions" WHERE "code" = 'mission_field_newsletters.create')`,
    );
    await queryRunner.query(
      `DELETE FROM "permissions" WHERE "code" = 'mission_field_newsletters.create'`,
    );
    await queryRunner.query(
      `ALTER TABLE "mission_field_newsletters" DROP CONSTRAINT "FK_mission_field_newsletters_author"`,
    );
    await queryRunner.query(
      `ALTER TABLE "mission_field_newsletters" DROP CONSTRAINT "FK_mission_field_newsletters_mission_field"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_mission_field_newsletters_field_created"`,
    );
    await queryRunner.query(`DROP TABLE "mission_field_newsletters"`);
  }
}
