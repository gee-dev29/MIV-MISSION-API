import { MigrationInterface, QueryRunner } from 'typeorm';
import {
  LEGACY_DEFAULT_ROLE_PERMISSIONS,
  LEGACY_DEFAULT_ROLES,
  LEGACY_ROUTE_PERMISSIONS,
} from './legacy-rbac-catalog';

export class CreateUsersRolesAndPermissions1794221452873 implements MigrationInterface {
  name = 'CreateUsersRolesAndPermissions1794221452873';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "admin_users" RENAME TO "users"`);
    await queryRunner.query(
      `CREATE TABLE "roles" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "code" character varying NOT NULL, "name" character varying NOT NULL, "description" text, "isSystem" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_roles_code" UNIQUE ("code"), CONSTRAINT "PK_roles" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "permissions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "code" character varying NOT NULL, "method" character varying(10) NOT NULL, "path" character varying NOT NULL, "description" text NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_permissions_code" UNIQUE ("code"), CONSTRAINT "PK_permissions" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "user_roles" ("userId" uuid NOT NULL, "roleId" uuid NOT NULL, CONSTRAINT "PK_user_roles" PRIMARY KEY ("userId", "roleId"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "role_permissions" ("roleId" uuid NOT NULL, "permissionId" uuid NOT NULL, CONSTRAINT "PK_role_permissions" PRIMARY KEY ("roleId", "permissionId"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_roles" ADD CONSTRAINT "FK_user_roles_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_roles" ADD CONSTRAINT "FK_user_roles_role" FOREIGN KEY ("roleId") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "role_permissions" ADD CONSTRAINT "FK_role_permissions_role" FOREIGN KEY ("roleId") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "role_permissions" ADD CONSTRAINT "FK_role_permissions_permission" FOREIGN KEY ("permissionId") REFERENCES "permissions"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `ALTER TABLE "users" ADD COLUMN "missionaryId" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD COLUMN "familyMemberId" uuid`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_users_missionaryId" ON "users" ("missionaryId") WHERE "missionaryId" IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_users_familyMemberId" ON "users" ("familyMemberId") WHERE "familyMemberId" IS NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "FK_users_missionary" FOREIGN KEY ("missionaryId") REFERENCES "missionaries"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "FK_users_family_member" FOREIGN KEY ("familyMemberId") REFERENCES "family_members"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );

    for (const role of LEGACY_DEFAULT_ROLES) {
      await queryRunner.query(
        `INSERT INTO "roles" ("code", "name", "description", "isSystem") VALUES ($1, $2, $3, true) ON CONFLICT ("code") DO NOTHING`,
        [role.code, role.name, role.description],
      );
    }

    for (const [code, method, path, description] of LEGACY_ROUTE_PERMISSIONS) {
      await queryRunner.query(
        `INSERT INTO "permissions" ("code", "method", "path", "description") VALUES ($1, $2, $3, $4) ON CONFLICT ("code") DO NOTHING`,
        [code, method, path, description],
      );
    }

    for (const [roleCode, permissionCodes] of Object.entries(
      LEGACY_DEFAULT_ROLE_PERMISSIONS,
    )) {
      for (const permissionCode of permissionCodes) {
        await queryRunner.query(
          `INSERT INTO "role_permissions" ("roleId", "permissionId") SELECT role.id, permission.id FROM "roles" role CROSS JOIN "permissions" permission WHERE role."code" = $1 AND permission."code" = $2 ON CONFLICT DO NOTHING`,
          [roleCode, permissionCode],
        );
      }
    }

    await queryRunner.query(
      `INSERT INTO "user_roles" ("userId", "roleId") SELECT "users"."id", "roles"."id" FROM "users" CROSS JOIN "roles" WHERE ("users"."role"::text = 'super_admin' AND "roles"."code" = 'super_admin') OR ("users"."role"::text = 'editor' AND "roles"."code" = 'field_manager')`,
    );
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "role"`);
    await queryRunner.query(`DROP TYPE "public"."admin_users_role_enum"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" DROP CONSTRAINT "FK_users_family_member"`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" DROP CONSTRAINT "FK_users_missionary"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_users_familyMemberId"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_users_missionaryId"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "familyMemberId"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "missionaryId"`);

    await queryRunner.query(
      `CREATE TYPE "public"."admin_users_role_enum" AS ENUM('super_admin', 'editor')`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD COLUMN "role" "public"."admin_users_role_enum" NOT NULL DEFAULT 'editor'`,
    );
    await queryRunner.query(
      `UPDATE "users" SET "role" = 'super_admin' WHERE "id" IN (SELECT user_role."userId" FROM "user_roles" user_role INNER JOIN "roles" role ON role."id" = user_role."roleId" WHERE role."code" = 'super_admin')`,
    );

    await queryRunner.query(`DROP TABLE "role_permissions"`);
    await queryRunner.query(`DROP TABLE "user_roles"`);
    await queryRunner.query(`DROP TABLE "permissions"`);
    await queryRunner.query(`DROP TABLE "roles"`);
    await queryRunner.query(`ALTER TABLE "users" RENAME TO "admin_users"`);
  }
}
