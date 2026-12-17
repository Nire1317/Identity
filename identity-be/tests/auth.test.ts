import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { FakeGitHub } from './fake-github';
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

describe('GitHub connection confirmation', () => {
  let context: TestContext;
  const github = new FakeGitHub();

  beforeEach(async () => {
    context = await createTestContext({
      GITHUB_CLIENT_ID: 'test-client-id',
      GITHUB_CLIENT_SECRET: 'test-client-secret',
    });
    github.calls = [];
    github.install();
  });

  afterEach(async () => {
    github.uninstall();
    await teardown(context);
  });

  /** Runs the OAuth redirect and callback, leaving a pending connection in the agent's session. */
  async function authorize(agent: ReturnType<typeof request.agent>) {
    const start = await agent.get('/api/auth/github').expect(302);
    const authorizeUrl = new URL(start.headers.location as string);
    expect(authorizeUrl.searchParams.get('prompt')).toBe('select_account');
    const state = authorizeUrl.searchParams.get('state') ?? '';

    const callback = await agent
      .get(`/api/auth/github/callback?code=test-code&state=${encodeURIComponent(state)}`)
      .expect(302);
    expect(callback.headers.location).toBe('http://localhost:5173/connect/github');
  }

  it('links nothing until the account is confirmed', async () => {
    const agent = request.agent(context.app);
    await authorize(agent);

    expect(await context.models.User.count({ where: { githubId: '4242' } })).toBe(0);
    const session = await agent.get('/api/auth/session').expect(200);
    expect(session.body.authenticated).toBe(false);

    const pending = await agent.get('/api/auth/github/pending').expect(200);
    expect(pending.body.pending).toMatchObject({
      login: 'octo-dev',
      name: 'Octo Dev',
      email: 'octo@example.com',
      scopes: ['read:user', 'user:email', 'public_repo'],
      currentLogin: null,
    });
    expect(JSON.stringify(pending.body)).not.toContain(github.oauthToken);

    const stored = await context.models.SessionRecord.findAll();
    expect(stored.map((record) => record.data).join('')).not.toContain(github.oauthToken);
  });

  it('requires an explicit JSON confirmation, then signs in and stores the token', async () => {
    const agent = request.agent(context.app);
    await authorize(agent);

    const unconfirmed = await agent.post('/api/auth/github/confirm').expect(422);
    expect(unconfirmed.body.error.code).toBe('VALIDATION_ERROR');
    expect(await context.models.User.count({ where: { githubId: '4242' } })).toBe(0);

    const confirmed = await agent
      .post('/api/auth/github/confirm')
      .send({ confirm: true })
      .expect(200);
    expect(confirmed.body.authenticated).toBe(true);
    expect(confirmed.body.user).toMatchObject({ login: 'octo-dev', connected: true });

    const session = await agent.get('/api/auth/session').expect(200);
    expect(session.body.user.login).toBe('octo-dev');

    await agent.get('/api/auth/github/pending').expect(404);
    await agent.post('/api/auth/github/confirm').send({ confirm: true }).expect(404);
  });

  it('warns when confirming would switch from the signed-in account', async () => {
    const { agent } = await signInDev(context);
    await authorize(agent);

    const pending = await agent.get('/api/auth/github/pending').expect(200);
    expect(pending.body.pending.currentLogin).toBe('demo-developer');
  });

  it('discards the pending account and revokes its token on cancel', async () => {
    const agent = request.agent(context.app);
    await authorize(agent);

    await agent.post('/api/auth/github/cancel').expect(200);

    await agent.get('/api/auth/github/pending').expect(404);
    expect(await context.models.User.count({ where: { githubId: '4242' } })).toBe(0);
    const revoke = github.calls.find(
      (call) => call.method === 'DELETE' && call.url === '/applications/test-client-id/token',
    );
    expect(revoke?.body).toEqual({ access_token: github.oauthToken });
  });

  it('rejects a pending connection after it expires', async () => {
    const agent = request.agent(context.app);
    await authorize(agent);

    const now = Date.now();
    vi.spyOn(Date, 'now').mockReturnValue(now + 11 * 60 * 1000);
    try {
      await agent.get('/api/auth/github/pending').expect(404);
      await agent.post('/api/auth/github/confirm').send({ confirm: true }).expect(404);
    } finally {
      vi.restoreAllMocks();
    }
    expect(await context.models.User.count({ where: { githubId: '4242' } })).toBe(0);
  });
});
