import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Express } from 'express';
import type { Sequelize } from 'sequelize';
import request from 'supertest';
import { createApp } from '../src/app';
import { loadConfig, type AppConfig } from '../src/config';
import { createSequelize } from '../src/config/database';
import { createModels, type ModelBundle, type User } from '../src/models';
import { runMigrations } from '../src/services/migrator';
import { seedDatabase } from '../src/services/seeder';
import { createTokenCipher } from '../src/utils/crypto';

export interface TestContext {
  app: Express;
  sequelize: Sequelize;
  models: ModelBundle;
  config: AppConfig;
  directory: string;
}

export async function createTestContext(env: NodeJS.ProcessEnv = {}): Promise<TestContext> {
  const directory = mkdtempSync(join(tmpdir(), 'profileforge-test-'));
  const config = loadConfig({
    NODE_ENV: 'test',
    SQLITE_STORAGE: join(directory, 'test.sqlite'),
    SESSION_SECRET: 'test-session-secret-that-is-long-enough',
    WEB_ORIGIN: 'http://localhost:5173',
    DEV_AUTH_ENABLED: 'true',
    ...env,
  });

  const sequelize = createSequelize(config);
  await runMigrations(sequelize);
  const models = createModels(sequelize);
  await seedDatabase(models);
  const app = createApp({ config, sequelize, models });

  return { app, sequelize, models, config, directory };
}

export async function teardown(context: TestContext): Promise<void> {
  await context.sequelize.close();
  rmSync(context.directory, { recursive: true, force: true });
}

export interface SignedInUser {
  agent: ReturnType<typeof request.agent>;
  user: User;
}

export async function signInDev(context: TestContext): Promise<SignedInUser> {
  const agent = request.agent(context.app);
  const response = await agent.post('/api/auth/dev').expect(200);
  const user = await context.models.User.findByPk(response.body.user.id as string);
  if (!user) throw new Error('Demo user was not created');
  return { agent, user };
}

export async function connectGitHub(
  context: TestContext,
  user: User,
  token = 'ghp_test_token_value',
): Promise<void> {
  const cipher = createTokenCipher(context.config.tokenEncryptionKey);
  await user.update({
    accessTokenEnc: cipher.encrypt(token),
    tokenScopes: ['public_repo', 'read:user'],
    tokenUpdatedAt: new Date(),
    connectedAt: new Date(),
  });
}

export function decodeBody(body: { content?: string }): string {
  return Buffer.from(body.content ?? '', 'base64').toString('utf8');
}
