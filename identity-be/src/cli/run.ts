import 'dotenv/config';
import process from 'node:process';
import { loadConfig, type AppConfig } from '../config';
import { connectDatabase, type Database } from '../config/database';
import { createLogger, type Logger } from '../config/logger';

export interface ScriptContext extends Database {
  config: AppConfig;
  logger: Logger;
}

/**
 * Shared harness for the `db:*` scripts: load config, connect, run the task, always close
 * the connection, and exit non-zero on failure.
 */
export function runScript(name: string, task: (context: ScriptContext) => Promise<void>): void {
  const run = async () => {
    const config = loadConfig();
    // Scripts are run by hand: log progress even where the server would be quiet.
    const logger = createLogger({
      ...config,
      logLevel: config.logLevel === 'silent' ? 'info' : config.logLevel,
    }).child({ script: name });

    const database = await connectDatabase(config, logger);
    try {
      await task({ ...database, config, logger });
    } finally {
      await database.sequelize.close();
    }
  };

  run().catch((error: unknown) => {
    console.error(`[${name}] failed:`, error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
