import 'dotenv/config';
import process from 'node:process';
import { loadConfig } from './config';
import { createSequelize } from './config/database';
import { runMigrations } from './services/migrator';

async function main(): Promise<void> {
  const config = loadConfig();
  const sequelize = createSequelize(config);

  try {
    await sequelize.authenticate();
    const applied = await runMigrations(sequelize);
    console.log(
      applied.length
        ? `[migrate] applied: ${applied.join(', ')}`
        : '[migrate] database is up to date',
    );
  } finally {
    await sequelize.close();
  }
}

main().catch((error: unknown) => {
  console.error('[migrate] failed:', error instanceof Error ? error.message : error);
  process.exit(1);
});
