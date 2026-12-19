import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAmountToPaymentEvents1797370000000 implements MigrationInterface {
  name = 'AddAmountToPaymentEvents1797370000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "payment_events" ADD COLUMN "amount" numeric(14,2)`,
    );

    // Backfill existing rows from the raw provider payload, normalized to major
    // currency units so they match donations.amount.
    // Paystack: data.amount (kobo/cents)
    await queryRunner.query(
      `UPDATE "payment_events"
       SET "amount" = ROUND((("rawPayload"->'data'->>'amount')::numeric) / 100, 2)
       WHERE "provider" = 'paystack'
         AND "rawPayload"->'data'->>'amount' IS NOT NULL`,
    );
    // Stripe: data.object.amount_total (cents)
    await queryRunner.query(
      `UPDATE "payment_events"
       SET "amount" = ROUND((("rawPayload"->'data'->'object'->>'amount_total')::numeric) / 100, 2)
       WHERE "provider" = 'stripe'
         AND "rawPayload"->'data'->'object'->>'amount_total' IS NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "payment_events" DROP COLUMN "amount"`,
    );
  }
}
