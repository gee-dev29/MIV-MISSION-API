import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitSchema1794221452870 implements MigrationInterface {
  name = 'InitSchema1794221452870';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."admin_users_role_enum" AS ENUM('super_admin', 'editor')`,
    );
    await queryRunner.query(
      `CREATE TABLE "admin_users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "email" character varying NOT NULL, "passwordHash" character varying NOT NULL, "name" character varying NOT NULL, "role" "public"."admin_users_role_enum" NOT NULL DEFAULT 'editor', "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_dcd0c8a4b10af9c986e510b9ecc" UNIQUE ("email"), CONSTRAINT "PK_06744d221bb6145dc61e5dc441d" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."family_members_relationship_enum" AS ENUM('spouse', 'child', 'other')`,
    );
    await queryRunner.query(
      `CREATE TABLE "family_members" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "fullName" character varying NOT NULL, "relationship" "public"."family_members_relationship_enum" NOT NULL, "dateOfBirth" date, "photoUrl" character varying, "missionaryId" uuid NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_186da7c7fcbf23775fdd888a747" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."missionaries_status_enum" AS ENUM('active', 'furlough', 'retired')`,
    );
    await queryRunner.query(
      `CREATE TABLE "missionaries" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "fullName" character varying NOT NULL, "title" character varying, "bio" text, "photoUrl" character varying, "email" character varying, "phone" character varying, "status" "public"."missionaries_status_enum" NOT NULL DEFAULT 'active', "assignedAt" date, "churchId" uuid, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_fbe2d8017ea1da6a0fc9f426e9c" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."payment_events_provider_enum" AS ENUM('stripe', 'paystack', 'flutterwave')`,
    );
    await queryRunner.query(
      `CREATE TABLE "payment_events" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "donationId" uuid NOT NULL, "provider" "public"."payment_events_provider_enum" NOT NULL, "eventType" character varying NOT NULL, "rawPayload" jsonb NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_9f1d16fc78b33e676940a32e8b5" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."donations_provider_enum" AS ENUM('stripe', 'paystack', 'flutterwave')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."donations_status_enum" AS ENUM('pending', 'successful', 'failed', 'refunded')`,
    );
    await queryRunner.query(
      `CREATE TABLE "donations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "reference" character varying NOT NULL, "donorName" character varying NOT NULL, "donorEmail" character varying NOT NULL, "amount" numeric(14,2) NOT NULL, "currency" character varying(3) NOT NULL, "churchId" uuid NOT NULL, "needId" uuid, "provider" "public"."donations_provider_enum" NOT NULL, "providerReference" character varying, "status" "public"."donations_status_enum" NOT NULL DEFAULT 'pending', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_c01355d6f6f50fc6d1b4a946abf" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_886502829ac274e30af4eb505c" ON "donations"  ("reference") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."churches_status_enum" AS ENUM('planned', 'planted', 'active')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."churches_verificationstatus_enum" AS ENUM('pending', 'verified', 'rejected')`,
    );
    await queryRunner.query(
      `CREATE TABLE "churches" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "country" character varying NOT NULL, "region" character varying, "city" character varying, "population" integer, "denomination" character varying, "foundedAt" date, "status" "public"."churches_status_enum" NOT NULL DEFAULT 'active', "description" text, "photoUrls" text, "latitude" double precision, "longitude" double precision, "verificationStatus" "public"."churches_verificationstatus_enum" NOT NULL DEFAULT 'pending', "verificationNote" text, "contactEmail" character varying, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_6048a6f37c897751d61cbb0347a" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."church_needs_type_enum" AS ENUM('building', 'water', 'medical', 'education', 'food', 'transport', 'equipment', 'other')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."church_needs_status_enum" AS ENUM('open', 'fulfilled')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."church_needs_verificationstatus_enum" AS ENUM('pending', 'verified', 'rejected')`,
    );
    await queryRunner.query(
      `CREATE TABLE "church_needs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "churchId" uuid NOT NULL, "type" "public"."church_needs_type_enum" NOT NULL, "description" text NOT NULL, "targetAmount" numeric(14,2) NOT NULL, "amountRaised" numeric(14,2) NOT NULL DEFAULT '0', "priority" integer NOT NULL DEFAULT '3', "status" "public"."church_needs_status_enum" NOT NULL DEFAULT 'open', "verificationStatus" "public"."church_needs_verificationstatus_enum" NOT NULL DEFAULT 'pending', "verificationNote" text, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_19d0a49998e5d0a96bf7e9d4f3f" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "family_members" ADD CONSTRAINT "FK_60636b725d23208a53c39ea63a4" FOREIGN KEY ("missionaryId") REFERENCES "missionaries"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "missionaries" ADD CONSTRAINT "FK_a714de356c6ff69a0364042d0f2" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "payment_events" ADD CONSTRAINT "FK_4a08e07544ef34c7c2c65582c03" FOREIGN KEY ("donationId") REFERENCES "donations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "donations" ADD CONSTRAINT "FK_06dd24902be9ab1c78edf548334" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "donations" ADD CONSTRAINT "FK_ab0f03d53ea830f6f6343a83d26" FOREIGN KEY ("needId") REFERENCES "church_needs"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "church_needs" ADD CONSTRAINT "FK_b05890c6ee0f0d10d3dd4c8dbfc" FOREIGN KEY ("churchId") REFERENCES "churches"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "church_needs" DROP CONSTRAINT "FK_b05890c6ee0f0d10d3dd4c8dbfc"`,
    );
    await queryRunner.query(
      `ALTER TABLE "donations" DROP CONSTRAINT "FK_ab0f03d53ea830f6f6343a83d26"`,
    );
    await queryRunner.query(
      `ALTER TABLE "donations" DROP CONSTRAINT "FK_06dd24902be9ab1c78edf548334"`,
    );
    await queryRunner.query(
      `ALTER TABLE "payment_events" DROP CONSTRAINT "FK_4a08e07544ef34c7c2c65582c03"`,
    );
    await queryRunner.query(
      `ALTER TABLE "missionaries" DROP CONSTRAINT "FK_a714de356c6ff69a0364042d0f2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "family_members" DROP CONSTRAINT "FK_60636b725d23208a53c39ea63a4"`,
    );
    await queryRunner.query(`DROP TABLE "church_needs"`);
    await queryRunner.query(
      `DROP TYPE "public"."church_needs_verificationstatus_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."church_needs_status_enum"`);
    await queryRunner.query(`DROP TYPE "public"."church_needs_type_enum"`);
    await queryRunner.query(`DROP TABLE "churches"`);
    await queryRunner.query(
      `DROP TYPE "public"."churches_verificationstatus_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."churches_status_enum"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_886502829ac274e30af4eb505c"`,
    );
    await queryRunner.query(`DROP TABLE "donations"`);
    await queryRunner.query(`DROP TYPE "public"."donations_status_enum"`);
    await queryRunner.query(`DROP TYPE "public"."donations_provider_enum"`);
    await queryRunner.query(`DROP TABLE "payment_events"`);
    await queryRunner.query(
      `DROP TYPE "public"."payment_events_provider_enum"`,
    );
    await queryRunner.query(`DROP TABLE "missionaries"`);
    await queryRunner.query(`DROP TYPE "public"."missionaries_status_enum"`);
    await queryRunner.query(`DROP TABLE "family_members"`);
    await queryRunner.query(
      `DROP TYPE "public"."family_members_relationship_enum"`,
    );
    await queryRunner.query(`DROP TABLE "admin_users"`);
    await queryRunner.query(`DROP TYPE "public"."admin_users_role_enum"`);
  }
}
