import { MigrationInterface, QueryRunner } from 'typeorm';

const REMOVED_ROLE_NAMES = [
  'Mission field manager',
  'Verifier',
  'Finance manager',
  'Family member',
];

export class LimitDefaultRoles1797410000000 implements MigrationInterface {
  name = 'LimitDefaultRoles1797410000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `INSERT INTO "roles" ("name", "isSystem") VALUES ('Supporter', true) ON CONFLICT ("name") DO NOTHING`,
    );
    await queryRunner.query(`DELETE FROM "roles" WHERE "name" = ANY($1)`, [
      REMOVED_ROLE_NAMES,
    ]);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const name of REMOVED_ROLE_NAMES) {
      await queryRunner.query(
        `INSERT INTO "roles" ("name", "isSystem") VALUES ($1, true) ON CONFLICT ("name") DO NOTHING`,
        [name],
      );
    }
    await queryRunner.query(`DELETE FROM "roles" WHERE "name" = 'Supporter'`);
  }
}
