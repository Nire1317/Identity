import { runMigrations } from '../services/migrator';
import { runScript } from './run';

runScript('migrate', async ({ sequelize, logger }) => {
  const applied = await runMigrations(sequelize);
  logger.info(applied.length ? `applied: ${applied.join(', ')}` : 'database is up to date');
});
