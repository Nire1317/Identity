import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { Sequelize } from 'sequelize';
import type { AppConfig } from '../config';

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
