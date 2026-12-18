import { MigrationInterface, QueryRunner } from 'typeorm';

export class TieMissionFieldNewslettersToMissionaries1797360000000 implements MigrationInterface {
  name = 'TieMissionFieldNewslettersToMissionaries1797360000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "mission_field_newsletters" ADD COLUMN "missionaryId" uuid`,
    );
    await queryRunner.query(
      `UPDATE "mission_field_newsletters" newsletter SET "missionaryId" = account."missionaryId" FROM "users" account WHERE newsletter."createdByUserId" = account."id" AND account."missionaryId" IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_mission_field_newsletters_missionary_created" ON "mission_field_newsletters" ("missionaryId", "createdAt")`,
    );
    await queryRunner.query(
      `ALTER TABLE "mission_field_newsletters" ADD CONSTRAINT "FK_mission_field_newsletters_missionary" FOREIGN KEY ("missionaryId") REFERENCES "missionaries"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `UPDATE "permissions" SET "path" = '/missionaries/:missionaryId/newsletters', "description" = 'Create and email a newsletter to the assigned missionary field subscribers' WHERE "code" = 'mission_field_newsletters.create'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "permissions" SET "path" = '/mission-fields/:missionFieldId/newsletters', "description" = 'Create and email a newsletter to a mission field subscribers' WHERE "code" = 'mission_field_newsletters.create'`,
    );
    await queryRunner.query(
      `ALTER TABLE "mission_field_newsletters" DROP CONSTRAINT "FK_mission_field_newsletters_missionary"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_mission_field_newsletters_missionary_created"`,
    );
    await queryRunner.query(
      `ALTER TABLE "mission_field_newsletters" DROP COLUMN "missionaryId"`,
    );
  }
}
