import 'dotenv/config';
import process from 'node:process';
import { loadConfig } from './config';
import { createSequelize } from './config/database';
import { createModels } from './models';
import { seedDatabase } from './services/seeder';

async function main(): Promise<void> {
  const config = loadConfig();
  const sequelize = createSequelize(config);

  try {
    await sequelize.authenticate();
    const models = createModels(sequelize);
    const seeded = await seedDatabase(models);
    console.log(
      `[seed] upserted ${seeded.templates} templates and ${seeded.components} components`,
    );
  } finally {
    await sequelize.close();
  }
}

main().catch((error: unknown) => {
  console.error('[seed] failed:', error instanceof Error ? error.message : error);
  process.exit(1);
});
