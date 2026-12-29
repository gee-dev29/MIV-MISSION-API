import { MigrationInterface, QueryRunner } from 'typeorm';

export class BackfillUserPhotoUrlsFromMissionaries1797430000000 implements MigrationInterface {
  name = 'BackfillUserPhotoUrlsFromMissionaries1797430000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "users" u SET "photoUrl" = m."photoUrl"
       FROM "missionaries" m
       WHERE u."missionaryId" = m."id"
         AND u."photoUrl" IS NULL
         AND m."photoUrl" IS NOT NULL
         AND m."photoUrl" <> ''`,
    );
  }

  public async down(): Promise<void> {
    // Data backfill is not reversible without tracking which rows were updated.
  }
}
