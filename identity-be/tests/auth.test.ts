import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createTestContext, signInDev, teardown, type TestContext } from './helpers';

describe('authentication and sessions', () => {
  let context: TestContext;

  beforeAll(async () => {
    context = await createTestContext();
  });

  afterAll(async () => {
    await teardown(context);
  });

  it('reports an anonymous session without leaking configuration secrets', async () => {
    const response = await request(context.app).get('/api/auth/session').expect(200);
    expect(response.body).toMatchObject({
      authenticated: false,
      user: null,
      githubOAuthConfigured: false,
    });
    expect(JSON.stringify(response.body)).not.toContain(context.config.session.secret);
  });

  it('requires authentication for project routes', async () => {
    const response = await request(context.app).get('/api/projects').expect(401);
    expect(response.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('creates a development session and persists it in the database', async () => {
    const { agent } = await signInDev(context);

    const session = await agent.get('/api/auth/session').expect(200);
    expect(session.body.authenticated).toBe(true);
    expect(session.body.user.login).toBe('demo-developer');
    expect(session.body.user.connected).toBe(false);

    const project = await agent.post('/api/projects').send({}).expect(201);
    expect(project.body.project.id).toBeTruthy();

    const stored = await context.models.SessionRecord.findOne();
    expect(stored).toBeTruthy();
    expect(stored?.data).not.toContain('accessToken');
  });

  it('logs out and invalidates the session row', async () => {
    const { agent } = await signInDev(context);
    await agent.post('/api/auth/logout').expect(200);
    const session = await agent.get('/api/auth/session').expect(200);
    expect(session.body.authenticated).toBe(false);
  });

  it('disables development sign-in when the flag is off', async () => {
    const guarded = await createTestContext({ DEV_AUTH_ENABLED: 'false' });
    try {
      const response = await request(guarded.app).post('/api/auth/dev');
      expect(response.status).toBe(404);
    } finally {
      await teardown(guarded);
    }
  });

  it('refuses to start GitHub OAuth without credentials', async () => {
    const response = await request(context.app).get('/api/auth/github').expect(503);
    expect(response.body.error.code).toBe('GITHUB_NOT_CONFIGURED');
  });
});
