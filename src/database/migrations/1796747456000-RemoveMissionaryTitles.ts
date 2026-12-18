import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveMissionaryTitles1796747456000 implements MigrationInterface {
  name = 'RemoveMissionaryTitles1796747456000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "missionary_postings" DROP COLUMN "missionaryTitle"`,
    );
    await queryRunner.query(`ALTER TABLE "missionaries" DROP COLUMN "title"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "missionaries" ADD "title" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "missionary_postings" ADD "missionaryTitle" character varying`,
    );
  }
}
