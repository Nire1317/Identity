import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { Sequelize } from 'sequelize';
import type { AppConfig } from '.';
import type { Logger } from './logger';
import { createModels, type ModelBundle } from '../models';

export function createSequelize(config: AppConfig): Sequelize {
  if (config.database.dialect === 'postgres') {
    return new Sequelize(config.database.url, {
      dialect: 'postgres',
      logging: false,
      dialectOptions: config.database.ssl
        ? { ssl: { require: true, rejectUnauthorized: false } }
        : undefined,
      pool: { max: 5, min: 0, idle: 10_000, acquire: 30_000 },
    });
  }

  if (config.database.storage !== ':memory:') {
    mkdirSync(dirname(config.database.storage), { recursive: true });
  }
  return new Sequelize({
    dialect: 'sqlite',
    storage: config.database.storage,
    logging: false,
    pool: { max: 1, min: 0, idle: 10_000 },
  });
}

/** Where we connected, for the startup log. Never includes credentials. */
function describeDatabase(config: AppConfig): string {
  if (config.database.dialect === 'sqlite') return `sqlite: ${config.database.storage}`;
  try {
    const { hostname, port } = new URL(config.database.url);
    return `postgres: ${hostname}${port ? `:${port}` : ''}${config.database.ssl ? ', ssl' : ''}`;
  } catch {
    return 'postgres';
  }
}

export interface Database {
  sequelize: Sequelize;
  models: ModelBundle;
}

/** Open the connection, verify it and load the models. Closes the pool if it cannot connect. */
export async function connectDatabase(config: AppConfig, logger: Logger): Promise<Database> {
  const sequelize = createSequelize(config);
  try {
    await sequelize.authenticate();
  } catch (error) {
    await sequelize.close().catch(() => undefined);
    throw error;
  }
  logger.info(`database connected (${describeDatabase(config)})`);
  return { sequelize, models: createModels(sequelize) };
}
