import 'dotenv/config';
import { createServer } from 'node:http';
import process from 'node:process';
import { loadConfig } from './config';
import { createSequelize } from './config/database';
import { createModels } from './models';
import { runMigrations } from './services/migrator';
import { seedDatabase } from './services/seeder';
import { createApp } from './app';
import type { SequelizeSessionStore } from './utils/session-store';

async function main(): Promise<void> {
  const config = loadConfig();
  const sequelize = createSequelize(config);
  await sequelize.authenticate();
  console.log(
    `[api] database connected (${config.database.dialect === 'postgres' ? 'postgres' : 'sqlite'})`,
  );

  const models = createModels(sequelize);

  if (config.runMigrationsOnStart) {
    const applied = await runMigrations(sequelize);
    console.log(
      applied.length
        ? `[api] migrations applied: ${applied.join(', ')}`
        : '[api] migrations up to date',
    );
  }

  if (config.runSeedOnStart) {
    const seeded = await seedDatabase(models);
    console.log(`[api] seeded ${seeded.templates} templates, ${seeded.components} components`);
  }

  const app = createApp({ config, sequelize, models });
  const sessionStore = app.locals.sessionStore as SequelizeSessionStore;
  await sessionStore.clearExpired().catch(() => undefined);

  const server = createServer(app);
  server.on('error', (error: NodeJS.ErrnoException) => {
    if (error.code === 'EADDRINUSE') {
      console.error(
        `[api] Port ${config.port} is already in use. Another API (often an earlier \`npm run dev\`) ` +
          'is still running: stop it, or set PORT in identity-be/.env to use a different port.',
      );
    } else {
      console.error('[api] server error:', error.message);
    }
    void sequelize.close().finally(() => process.exit(1));
  });
  server.listen(config.port, () => {
    console.log(`[api] Identity API listening on http://localhost:${config.port}`);
    console.log(`[api] web origin: ${config.webOrigin}`);
    if (!config.github.configured) {
      console.log(
        '[api] GitHub OAuth not configured: set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET.',
      );
    }
  });

  const cleanup = setInterval(
    () => {
      void sessionStore.clearExpired().catch(() => undefined);
    },
    6 * 60 * 60 * 1000,
  );
  cleanup.unref();

  let shuttingDown = false;
  const shutdown = (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`[api] ${signal} received, shutting down`);
    clearInterval(cleanup);
    server.close(() => {
      void sequelize.close().finally(() => process.exit(0));
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((error: unknown) => {
  console.error('[api] fatal startup error:', error instanceof Error ? error.message : error);
  process.exit(1);
});
