import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateNewsletterSubscriptions1797240000000 implements MigrationInterface {
  name = 'CreateNewsletterSubscriptions1797240000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "newsletter_subscriptions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "email" character varying NOT NULL, "missionFieldId" uuid NOT NULL, "isActive" boolean NOT NULL DEFAULT true, "consentedAt" TIMESTAMP NOT NULL, "unsubscribedAt" TIMESTAMP, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_newsletter_subscriptions" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_newsletter_subscriptions_email_field" ON "newsletter_subscriptions" ("email", "missionFieldId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_newsletter_subscriptions_field_active" ON "newsletter_subscriptions" ("missionFieldId", "isActive")`,
    );
    await queryRunner.query(
      `ALTER TABLE "newsletter_subscriptions" ADD CONSTRAINT "FK_newsletter_subscriptions_mission_field" FOREIGN KEY ("missionFieldId") REFERENCES "mission_fields"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `INSERT INTO "permissions" ("code", "method", "path", "description") VALUES ('newsletter_subscriptions.read', 'GET', '/newsletter-subscriptions/mission-fields/:missionFieldId', 'List active newsletter subscribers for a mission field') ON CONFLICT ("code") DO NOTHING`,
    );
    await queryRunner.query(
      `INSERT INTO "role_permissions" ("roleId", "permissionId") SELECT role.id, permission.id FROM "roles" role CROSS JOIN "permissions" permission WHERE role."name" = 'Super administrator' AND permission."code" = 'newsletter_subscriptions.read' ON CONFLICT DO NOTHING`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "role_permissions" WHERE "permissionId" = (SELECT "id" FROM "permissions" WHERE "code" = 'newsletter_subscriptions.read')`,
    );
    await queryRunner.query(
      `DELETE FROM "permissions" WHERE "code" = 'newsletter_subscriptions.read'`,
    );
    await queryRunner.query(
      `ALTER TABLE "newsletter_subscriptions" DROP CONSTRAINT "FK_newsletter_subscriptions_mission_field"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_newsletter_subscriptions_field_active"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."UQ_newsletter_subscriptions_email_field"`,
    );
    await queryRunner.query(`DROP TABLE "newsletter_subscriptions"`);
  }
}
