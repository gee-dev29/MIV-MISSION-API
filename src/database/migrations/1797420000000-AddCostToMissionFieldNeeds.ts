import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddCostToMissionFieldNeeds1797420000000 implements MigrationInterface {
  name = 'AddCostToMissionFieldNeeds1797420000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "mission_field_needs" ADD COLUMN IF NOT EXISTS "cost" numeric(14,2)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "mission_field_needs" DROP COLUMN IF EXISTS "cost"`,
    );
  }
}
