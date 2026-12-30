import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAccountActivationTokens1797480000000 implements MigrationInterface {
  name = 'CreateAccountActivationTokens1797480000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "account_activation_tokens" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "userId" uuid NOT NULL,
        "tokenHash" character varying(64) NOT NULL,
        "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_account_activation_tokens" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_account_activation_tokens_tokenHash" UNIQUE ("tokenHash"),
        CONSTRAINT "FK_account_activation_tokens_user" FOREIGN KEY ("userId")
          REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_account_activation_tokens_userId" ON "account_activation_tokens" ("userId")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "account_activation_tokens"`);
  }
}
