import 'dotenv/config';
import process from 'node:process';
import { loadConfig } from './config';
import { createSequelize } from './config/database';
import { createModels } from './models';
import { rollbackAll, runMigrations } from './services/migrator';
import { seedDatabase } from './services/seeder';

async function main(): Promise<void> {
  const config = loadConfig();
  if (config.isProduction) {
    throw new Error('db:reset drops every table and cannot run with NODE_ENV=production.');
  }

  const sequelize = createSequelize(config);

  try {
    await sequelize.authenticate();
    const rolledBack = await rollbackAll(sequelize);
    console.log(
      rolledBack.length
        ? `[reset] rolled back: ${rolledBack.join(', ')}`
        : '[reset] nothing to drop',
    );

    const applied = await runMigrations(sequelize);
    console.log(`[reset] applied: ${applied.join(', ') || 'none'}`);

    const models = createModels(sequelize);
    const seeded = await seedDatabase(models);
    console.log(`[reset] seeded ${seeded.templates} templates and ${seeded.components} components`);
  } finally {
    await sequelize.close();
  }
}

main().catch((error: unknown) => {
  console.error('[reset] failed:', error instanceof Error ? error.message : error);
  process.exit(1);
});
