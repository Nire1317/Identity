import { seedDatabase } from '../services/seeder';
import { runScript } from './run';

runScript('seed', async ({ models, logger }) => {
  const seeded = await seedDatabase(models);
  logger.info(`upserted ${seeded.templates} templates and ${seeded.components} components`);
});
