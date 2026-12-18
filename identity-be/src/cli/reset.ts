import { rollbackAll, runMigrations } from '../services/migrator';
import { seedDatabase } from '../services/seeder';
import { runScript } from './run';

runScript('reset', async ({ config, sequelize, models, logger }) => {
  if (config.isProduction) {
    throw new Error('db:reset drops every table and cannot run with NODE_ENV=production.');
  }

  const rolledBack = await rollbackAll(sequelize);
  logger.info(rolledBack.length ? `rolled back: ${rolledBack.join(', ')}` : 'nothing to drop');

  const applied = await runMigrations(sequelize);
  logger.info(`applied: ${applied.join(', ') || 'none'}`);

  const seeded = await seedDatabase(models);
  logger.info(`seeded ${seeded.templates} templates and ${seeded.components} components`);
});
