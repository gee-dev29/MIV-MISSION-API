import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateMissionaryPostings1794221452872 implements MigrationInterface {
  name = 'CreateMissionaryPostings1794221452872';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "mission_fields" DROP COLUMN "latitude"`,
    );
    await queryRunner.query(
      `ALTER TABLE "mission_fields" DROP COLUMN "longitude"`,
    );
    await queryRunner.query(
      `CREATE TABLE "missionary_postings" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "missionaryId" uuid, "missionaryName" character varying NOT NULL, "missionaryTitle" character varying, "missionFieldId" uuid NOT NULL, "startedAt" date, "endedAt" date, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_missionary_postings" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_missionary_postings_field_dates" ON "missionary_postings" ("missionFieldId", "startedAt")`,
    );
    await queryRunner.query(
      `ALTER TABLE "missionary_postings" ADD CONSTRAINT "FK_missionary_postings_missionary" FOREIGN KEY ("missionaryId") REFERENCES "missionaries"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "missionary_postings" ADD CONSTRAINT "FK_missionary_postings_mission_field" FOREIGN KEY ("missionFieldId") REFERENCES "mission_fields"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `INSERT INTO "missionary_postings" ("missionaryId", "missionaryName", "missionaryTitle", "missionFieldId", "startedAt", "endedAt", "createdAt", "updatedAt") SELECT "id", "fullName", "title", "missionFieldId", "assignedAt", NULL, "createdAt", "updatedAt" FROM "missionaries" WHERE "missionFieldId" IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_missionary_postings_active_missionary" ON "missionary_postings" ("missionaryId") WHERE "missionaryId" IS NOT NULL AND "endedAt" IS NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "public"."IDX_missionary_postings_active_missionary"`,
    );
    await queryRunner.query(
      `ALTER TABLE "missionary_postings" DROP CONSTRAINT "FK_missionary_postings_mission_field"`,
    );
    await queryRunner.query(
      `ALTER TABLE "missionary_postings" DROP CONSTRAINT "FK_missionary_postings_missionary"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_missionary_postings_field_dates"`,
    );
    await queryRunner.query(`DROP TABLE "missionary_postings"`);
    await queryRunner.query(
      `ALTER TABLE "mission_fields" ADD "longitude" double precision`,
    );
    await queryRunner.query(
      `ALTER TABLE "mission_fields" ADD "latitude" double precision`,
    );
  }
}
