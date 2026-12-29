import { MigrationInterface, QueryRunner } from 'typeorm';

export class DropUserFamilyMemberId1797440000000 implements MigrationInterface {
  name = 'DropUserFamilyMemberId1797440000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" DROP COLUMN IF EXISTS "familyMemberId"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "familyMemberId" uuid`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "IDX_users_familyMemberId" ON "users" ("familyMemberId") WHERE "familyMemberId" IS NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "FK_users_family_member" FOREIGN KEY ("familyMemberId") REFERENCES "family_members"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }
}
