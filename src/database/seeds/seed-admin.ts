import 'dotenv/config';
import * as bcrypt from 'bcrypt';
import { cliDataSource } from '../../config/typeorm.config';
import { Role } from '../../roles/entities/role.entity';
import { SUPER_ADMIN_ROLE_NAME } from '../../roles/role.constants';
import { User } from '../../users/entities/user.entity';

async function seed() {
  const email = process.env.SEED_SUPER_ADMIN_EMAIL;
  const password = process.env.SEED_SUPER_ADMIN_PASSWORD;

  if (!email || !password) {
    console.error(
      'SEED_SUPER_ADMIN_EMAIL and SEED_SUPER_ADMIN_PASSWORD must be set in the environment.',
    );
    process.exit(1);
  }

  await cliDataSource.initialize();
  const repo = cliDataSource.getRepository(User);

  const existing = await repo.findOne({ where: { email } });
  if (existing) {
    console.log(`User ${email} already exists. Skipping.`);
    await cliDataSource.destroy();
    return;
  }

  const superAdminRole = await cliDataSource
    .getRepository(Role)
    .findOne({ where: { name: SUPER_ADMIN_ROLE_NAME } });
  if (!superAdminRole) {
    throw new Error(
      'Super administrator role is missing; run migrations first.',
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = repo.create({
    email,
    passwordHash,
    name: 'Super Admin',
    roles: [superAdminRole],
  });
  await repo.save(user);

  console.log(`Seeded super administrator: ${email}`);
  await cliDataSource.destroy();
}

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
