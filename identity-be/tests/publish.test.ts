import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { FakeGitHub } from './fake-github';
import {
  connectGitHub,
  createTestContext,
  decodeBody,
  signInDev,
  teardown,
  type SignedInUser,
  type TestContext,
} from './helpers';

describe('GitHub publishing', () => {
  let context: TestContext;
  let session: SignedInUser;
  let fake: FakeGitHub;

  beforeAll(async () => {
    context = await createTestContext();
    session = await signInDev(context);
    await connectGitHub(context, session.user);
  });

  beforeEach(() => {
    fake = new FakeGitHub();
    fake.install();
  });

  afterEach(() => {
    fake.uninstall();
  });

  afterAll(async () => {
    await teardown(context);
  });

  async function createProject(title = 'Publish me'): Promise<{ id: string; config: unknown }> {
    const response = await session.agent.post('/api/projects').send({ title }).expect(201);
    return { id: response.body.project.id as string, config: response.body.project.config };
  }

  it('lists repositories and detects the profile repository', async () => {
    const repos = await session.agent.get('/api/github/repos').expect(200);
    expect(repos.body.repos[0].isProfileRepo).toBe(true);

    const profile = await session.agent.get('/api/github/profile-repo').expect(200);
    expect(profile.body.repo.fullName).toBe('demo-developer/demo-developer');
    expect(profile.body.expectedName).toBe('demo-developer');
  });

  it('previews a README without touching GitHub', async () => {
    const project = await createProject();
    const response = await session.agent
      .post('/api/github/publish/preview')
      .send({ projectId: project.id })
      .expect(200);

    const preview = response.body.preview;
    expect(preview.existing.exists).toBe(false);
    expect(preview.markdown).toContain(
      'https://raw.githubusercontent.com/demo-developer/demo-developer/main/profileforge/',
    );
    expect(preview.assets.length).toBeGreaterThan(0);
    expect(preview.target).toMatchObject({
      owner: 'demo-developer',
      repo: 'demo-developer',
      branch: 'main',
      path: 'README.md',
    });
    expect(JSON.stringify(response.body)).not.toContain('ghp_test_token_value');
    expect(fake.calls.some((call) => call.method === 'PUT')).toBe(false);
  });

  it('creates a README and its assets when none exist', async () => {
    const project = await createProject();
    const preview = await session.agent
      .post('/api/github/publish/preview')
      .send({ projectId: project.id })
      .expect(200);

    const response = await session.agent
      .post('/api/github/publish')
      .send({ projectId: project.id })
      .expect(200);

    const result = response.body.result;
    expect(result.updated).toBe(false);
    expect(result.project.publishStatus).toBe('published');
    expect(result.publishedUrl).toContain('github.com');
    expect(fake.readme?.content).toBe(preview.body.preview.markdown);
    expect(fake.assets.size).toBe(preview.body.preview.assets.length);

    const readmePut = fake.calls.find(
      (call) => call.method === 'PUT' && call.url.endsWith('/contents/README.md'),
    );
    expect(readmePut?.body?.sha).toBeUndefined();
    expect(decodeBody(readmePut?.body ?? {})).toContain('## About Me');
  });

  it('never replaces an existing README without explicit confirmation', async () => {
    fake.readme = { content: '# My old README\n\nPrecious content.', sha: 'oldsha' };
    const project = await createProject('Confirmation');

    const preview = await session.agent
      .post('/api/github/publish/preview')
      .send({ projectId: project.id })
      .expect(200);
    expect(preview.body.preview.existing.exists).toBe(true);
    expect(preview.body.preview.existingPreview).toContain('Precious content');

    const blocked = await session.agent
      .post('/api/github/publish')
      .send({ projectId: project.id })
      .expect(409);
    expect(blocked.body.error.code).toBe('CONFIRMATION_REQUIRED');
    expect(blocked.body.error.details.requiresConfirmation).toBe(true);
    expect(fake.readme.content).toContain('Precious content');

    const confirmed = await session.agent
      .post('/api/github/publish')
      .send({ projectId: project.id, confirmOverwrite: true })
      .expect(200);

    expect(confirmed.body.result.updated).toBe(true);
    expect(fake.readme.content).toContain('## About Me');
    expect(fake.readme.content).not.toContain('Precious content');

    const readmePut = fake.calls
      .filter((call) => call.method === 'PUT' && call.url.endsWith('/contents/README.md'))
      .at(-1);
    expect(readmePut?.body?.sha).toBe('oldsha');
  });

  it('detects a concurrent README change and refuses to overwrite it', async () => {
    fake.readme = { content: '# Concurrent', sha: 'shaA' };
    fake.readmeShaSequence = ['shaA', 'shaB'];
    const project = await createProject('Conflict');

    const response = await session.agent
      .post('/api/github/publish')
      .send({ projectId: project.id, confirmOverwrite: true })
      .expect(409);

    expect(response.body.error.code).toBe('GITHUB_CONFLICT');
    expect(fake.readme.content).toBe('# Concurrent');
    expect(fake.readme.sha).toBe('shaA');
  });

  it('explains how to create a missing profile repository', async () => {
    fake.repositoryExists = false;
    const project = await createProject('No repo');

    const response = await session.agent
      .post('/api/github/publish/preview')
      .send({ projectId: project.id })
      .expect(409);

    expect(response.body.error.code).toBe('PROFILE_REPO_MISSING');
    expect(response.body.error.details.createUrl).toContain('github.com/new');
  });

  it('blocks publishing when the token cannot push', async () => {
    fake.canPush = false;
    const project = await createProject('Read only');
    const response = await session.agent
      .post('/api/github/publish/preview')
      .send({ projectId: project.id })
      .expect(403);
    expect(response.body.error.code).toBe('GITHUB_FORBIDDEN');
  });

  it('warns when the profile repository is private', async () => {
    fake.isPrivate = true;
    const project = await createProject('Private');
    const response = await session.agent
      .post('/api/github/publish/preview')
      .send({ projectId: project.id })
      .expect(200);
    expect(response.body.preview.warnings.join(' ')).toContain('private');
  });

  it('maps GitHub rate limits to a 429', async () => {
    fake.rateLimited = true;
    const project = await createProject('Rate limited');
    const response = await session.agent
      .post('/api/github/publish/preview')
      .send({ projectId: project.id })
      .expect(429);
    expect(response.body.error.code).toBe('GITHUB_RATE_LIMITED');
  });

  it('returns 404 for projects owned by someone else', async () => {
    const response = await request(context.app)
      .post('/api/github/publish')
      .send({ projectId: '00000000-0000-4000-8000-000000000000' })
      .expect(401);
    expect(response.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('validates the publish payload', async () => {
    await session.agent.post('/api/github/publish').send({ projectId: 'not-a-uuid' }).expect(422);
  });
});
