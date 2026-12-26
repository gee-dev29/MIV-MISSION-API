import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreatePaidSubscriptions1797380000000 implements MigrationInterface {
  name = 'CreatePaidSubscriptions1797380000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "paid_subscriptions_provider_enum" AS ENUM ('stripe', 'paystack')`,
    );
    await queryRunner.query(
      `CREATE TYPE "paid_subscriptions_interval_enum" AS ENUM ('weekly', 'monthly', 'quarterly', 'yearly')`,
    );
    await queryRunner.query(
      `CREATE TYPE "paid_subscriptions_status_enum" AS ENUM ('pending', 'active', 'past_due', 'cancelled')`,
    );
    await queryRunner.query(
      `CREATE TABLE "paid_subscriptions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "reference" character varying NOT NULL, "donorName" character varying NOT NULL, "donorEmail" character varying NOT NULL, "provider" paid_subscriptions_provider_enum NOT NULL, "providerSubscriptionId" character varying, "providerCustomerId" character varying, "amount" numeric(14,2) NOT NULL, "currency" character varying(3) NOT NULL, "interval" paid_subscriptions_interval_enum NOT NULL DEFAULT 'monthly', "missionFieldId" uuid NOT NULL, "missionFieldNeedId" uuid, "status" paid_subscriptions_status_enum NOT NULL DEFAULT 'pending', "currentPeriodStart" TIMESTAMP, "currentPeriodEnd" TIMESTAMP, "cancelledAt" TIMESTAMP, "reminderSent" jsonb NOT NULL DEFAULT '{}', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_paid_subscriptions" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_paid_subscriptions_reference" ON "paid_subscriptions" ("reference")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_paid_subscriptions_field_status" ON "paid_subscriptions" ("missionFieldId", "status")`,
    );
    await queryRunner.query(
      `ALTER TABLE "paid_subscriptions" ADD CONSTRAINT "FK_paid_subscriptions_mission_field" FOREIGN KEY ("missionFieldId") REFERENCES "mission_fields"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "paid_subscriptions" ADD CONSTRAINT "FK_paid_subscriptions_mission_field_need" FOREIGN KEY ("missionFieldNeedId") REFERENCES "mission_field_needs"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `INSERT INTO "permissions" ("code", "method", "path", "description") VALUES ('paid_subscriptions.read', 'GET', '/paid-subscriptions', 'List paid supporter subscriptions') ON CONFLICT ("code") DO NOTHING`,
    );
    await queryRunner.query(
      `INSERT INTO "role_permissions" ("roleId", "permissionId") SELECT role.id, permission.id FROM "roles" role CROSS JOIN "permissions" permission WHERE role."name" IN ('Super administrator', 'Finance manager') AND permission."code" = 'paid_subscriptions.read' ON CONFLICT DO NOTHING`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "role_permissions" WHERE "permissionId" = (SELECT "id" FROM "permissions" WHERE "code" = 'paid_subscriptions.read')`,
    );
    await queryRunner.query(
      `DELETE FROM "permissions" WHERE "code" = 'paid_subscriptions.read'`,
    );
    await queryRunner.query(
      `ALTER TABLE "paid_subscriptions" DROP CONSTRAINT "FK_paid_subscriptions_mission_field_need"`,
    );
    await queryRunner.query(
      `ALTER TABLE "paid_subscriptions" DROP CONSTRAINT "FK_paid_subscriptions_mission_field"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_paid_subscriptions_field_status"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_paid_subscriptions_reference"`,
    );
    await queryRunner.query(`DROP TABLE "paid_subscriptions"`);
    await queryRunner.query(`DROP TYPE "paid_subscriptions_status_enum"`);
    await queryRunner.query(`DROP TYPE "paid_subscriptions_interval_enum"`);
    await queryRunner.query(`DROP TYPE "paid_subscriptions_provider_enum"`);
  }
}
