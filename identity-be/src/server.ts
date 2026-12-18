import 'dotenv/config';
import { createServer, type Server } from 'node:http';
import process from 'node:process';
import { createApp } from './app';
import { loadConfig, type AppConfig } from './config';
import { connectDatabase } from './config/database';
import { createLogger, type Logger } from './config/logger';
import { runMigrations } from './services/migrator';
import { seedDatabase } from './services/seeder';
import { SequelizeSessionStore } from './utils/session-store';

const SESSION_PRUNE_INTERVAL_MS = 6 * 60 * 60 * 1000;
const SHUTDOWN_TIMEOUT_MS = 10_000;

function listen(server: Server, config: AppConfig): Promise<void> {
  return new Promise((resolve, reject) => {
    const onError = (error: NodeJS.ErrnoException) => {
      reject(
        error.code === 'EADDRINUSE'
          ? new Error(
              `Port ${config.port} is already in use. Another API (often an earlier \`npm run dev\`) ` +
                'is still running: stop it, or set PORT in identity-be/.env to use a different port.',
            )
          : error,
      );
    };
    server.once('error', onError);
    server.listen(config.port, () => {
      server.off('error', onError);
      resolve();
    });
  });
}

async function start(config: AppConfig, logger: Logger): Promise<void> {
  const { sequelize, models } = await connectDatabase(config, logger);

  try {
    if (config.runMigrationsOnStart) {
      const applied = await runMigrations(sequelize);
      logger.info(
        applied.length ? `migrations applied: ${applied.join(', ')}` : 'migrations up to date',
      );
    }
    if (config.runSeedOnStart) {
      const seeded = await seedDatabase(models);
      logger.info(`seeded ${seeded.templates} templates, ${seeded.components} components`);
    }

    const sessionStore = new SequelizeSessionStore(models.SessionRecord);
    const pruneSessions = () =>
      sessionStore
        .clearExpired()
        .catch((error: unknown) => logger.warn({ err: error }, 'expired session cleanup failed'));
    await pruneSessions();
    const pruneTimer = setInterval(pruneSessions, SESSION_PRUNE_INTERVAL_MS).unref();

    const app = createApp({ config, sequelize, models, logger, sessionStore });
    const server = createServer(app);
    await listen(server, config);

    logger.info(`Identity API listening on http://localhost:${config.port}`);
    logger.info(`accepting requests from ${config.webOrigin}`);
    if (!config.github.configured) {
      logger.warn('GitHub OAuth not configured: set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET.');
    }

    let shuttingDown = false;
    const shutdown = (signal: NodeJS.Signals) => {
      if (shuttingDown) {
        logger.warn(`${signal} received again, forcing exit`);
        process.exit(1);
      }
      shuttingDown = true;
      logger.info(`${signal} received, shutting down`);

      clearInterval(pruneTimer);
      setTimeout(() => {
        logger.error(`shutdown took longer than ${SHUTDOWN_TIMEOUT_MS / 1000}s, forcing exit`);
        process.exit(1);
      }, SHUTDOWN_TIMEOUT_MS).unref();

      server.close(() => {
        sequelize
          .close()
          .then(() => logger.info('shutdown complete'))
          .catch((error: unknown) => {
            logger.error({ err: error }, 'error while closing the database');
            process.exitCode = 1;
          });
      });
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  } catch (error) {
    await sequelize.close().catch(() => undefined);
    throw error;
  }
}

function main(): void {
  let config: AppConfig;
  try {
    config = loadConfig();
  } catch (error) {
    // Config errors happen before a logger exists.
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
    return;
  }

  const logger = createLogger(config);
  start(config, logger).catch((error: unknown) => {
    logger.fatal({ err: error }, 'failed to start');
    process.exitCode = 1;
  });
}

main();
