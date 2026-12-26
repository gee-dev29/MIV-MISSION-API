import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPaidSubscriptionProviderTokens1797390000000 implements MigrationInterface {
  name = 'AddPaidSubscriptionProviderTokens1797390000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "paid_subscriptions" ADD COLUMN IF NOT EXISTS "providerEmailToken" character varying`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_paid_subscriptions_provider_subscription_id" ON "paid_subscriptions" ("providerSubscriptionId")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_paid_subscriptions_provider_subscription_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "paid_subscriptions" DROP COLUMN IF EXISTS "providerEmailToken"`,
    );
  }
}
