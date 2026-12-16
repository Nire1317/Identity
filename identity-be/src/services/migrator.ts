import { SequelizeStorage, Umzug } from 'umzug';
import type { QueryInterface, Sequelize } from 'sequelize';
import { migrations } from '../migrations';

export type MigrationLogger = (message: string) => void;

export function createMigrator(sequelize: Sequelize, logger?: MigrationLogger) {
  const log = (message: string | Record<string, unknown>) =>
    logger?.(typeof message === 'string' ? message : JSON.stringify(message));

  return new Umzug<QueryInterface>({
    migrations,
    context: sequelize.getQueryInterface(),
    storage: new SequelizeStorage({ sequelize, tableName: 'schema_migrations' }),
    logger: logger
      ? {
          info: (message) => {
            log(message);
          },
          warn: (message) => {
            log(`warn: ${typeof message === 'string' ? message : JSON.stringify(message)}`);
          },
          error: (message) => {
            log(`error: ${typeof message === 'string' ? message : JSON.stringify(message)}`);
          },
          debug: () => undefined,
        }
      : undefined,
  });
}

export async function runMigrations(sequelize: Sequelize): Promise<string[]> {
  const applied = await createMigrator(sequelize).up();
  return applied.map((migration) => migration.name);
}

export async function rollbackAll(sequelize: Sequelize): Promise<string[]> {
  const rolledBack = await createMigrator(sequelize).down({ to: 0 });
  return rolledBack.map((migration) => migration.name);
}
