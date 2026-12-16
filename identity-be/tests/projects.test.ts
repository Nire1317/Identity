import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { officialTemplates } from '@profileforge/component-library';
import {
  createTestContext,
  signInDev,
  teardown,
  type TestContext,
  type SignedInUser,
} from './helpers';

describe('project CRUD', () => {
  let context: TestContext;
  let session: SignedInUser;

  beforeAll(async () => {
    context = await createTestContext();
    session = await signInDev(context);
  });

  afterAll(async () => {
    await teardown(context);
  });

  it('creates a default project with the MVP sections', async () => {
    const response = await session.agent
      .post('/api/projects')
      .send({ title: 'My profile' })
      .expect(201);

    expect(response.body.project.title).toBe('My profile');
    expect(response.body.project.publishStatus).toBe('draft');
    expect(response.body.project.config.sections).toHaveLength(8);
    expect(response.body.project.config.sections[0].type).toBe('hero');
  });

  it('creates a project from an official template', async () => {
    const template = officialTemplates[1]!;
    const response = await session.agent
      .post('/api/projects')
      .send({ templateSlug: template.slug })
      .expect(201);

    expect(response.body.project.templateSlug).toBe(template.slug);
    expect(
      response.body.project.config.sections.map(
        (section: { type: string; props: Record<string, unknown> }) => section.type,
      ),
    ).toEqual(template.config.sections.map((section) => section.type));
  });

  it('rejects invalid configurations with a 422', async () => {
    const response = await session.agent
      .post('/api/projects')
      .send({ config: { title: 'Broken', theme: {}, sections: [] } })
      .expect(422);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('persists edits and de-duplicates section ids', async () => {
    const created = await session.agent
      .post('/api/projects')
      .send({ title: 'Editable' })
      .expect(201);
    const projectId = created.body.project.id as string;
    const config = created.body.project.config;
    const duplicateId = 'duplicated-section';
    config.sections = [
      { ...config.sections[0], id: duplicateId },
      { ...config.sections[1], id: duplicateId },
    ];

    const updated = await session.agent
      .patch(`/api/projects/${projectId}`)
      .send({ config })
      .expect(200);

    const ids = updated.body.project.config.sections.map((section: { id: string }) => section.id);
    expect(new Set(ids).size).toBe(ids.length);

    const loaded = await session.agent.get(`/api/projects/${projectId}`).expect(200);
    expect(loaded.body.project.config.sections).toHaveLength(2);
  });

  it('rejects unknown body properties', async () => {
    const created = await session.agent.post('/api/projects').send({}).expect(201);
    await session.agent
      .patch(`/api/projects/${created.body.project.id}`)
      .send({ isAdmin: true })
      .expect(422);
  });

  it('duplicates a project with fresh section ids', async () => {
    const created = await session.agent
      .post('/api/projects')
      .send({ title: 'Original' })
      .expect(201);
    const response = await session.agent
      .post(`/api/projects/${created.body.project.id}/duplicate`)
      .expect(201);

    expect(response.body.project.title).toBe('Original copy');
    const originalIds = created.body.project.config.sections.map(
      (section: { id: string }) => section.id,
    );
    const copyIds = response.body.project.config.sections.map(
      (section: { id: string }) => section.id,
    );
    expect(copyIds).not.toEqual(originalIds);
    expect(response.body.project.config.sections[0].props).toEqual(
      created.body.project.config.sections[0].props,
    );
  });

  it('keeps projects private to their owner', async () => {
    const created = await session.agent
      .post('/api/projects')
      .send({ title: 'Private' })
      .expect(201);
    const stranger = await context.models.User.create({
      githubId: 'someone-else',
      login: 'someone-else',
      name: 'Someone Else',
      email: null,
      avatarUrl: null,
      accessTokenEnc: null,
      tokenScopes: null,
      tokenUpdatedAt: null,
      connectedAt: null,
    });
    const other = await context.models.Project.create({
      userId: stranger.id,
      title: 'Other project',
      config: created.body.project.config,
      templateSlug: null,
      publishStatus: 'draft',
    });

    await session.agent.get(`/api/projects/${other.id}`).expect(404);
    await session.agent.patch(`/api/projects/${other.id}`).send({ title: 'Hijacked' }).expect(404);
    await session.agent.delete(`/api/projects/${other.id}`).expect(404);
  });

  it('snapshots versions and restores them', async () => {
    const created = await session.agent
      .post('/api/projects')
      .send({ title: 'Versioned' })
      .expect(201);
    const projectId = created.body.project.id as string;
    const config = created.body.project.config;
    config.sections = config.sections.map(
      (section: { type: string; props: Record<string, unknown> }) =>
        section.type === 'about'
          ? { ...section, props: { ...section.props, heading: 'First edit' } }
          : section,
    );

    const saved = await session.agent
      .patch(`/api/projects/${projectId}`)
      .send({ config, snapshot: true })
      .expect(200);
    expect(saved.body.version.version).toBe(1);

    const secondConfig = saved.body.project.config;
    secondConfig.sections = secondConfig.sections.map(
      (section: { type: string; props: Record<string, unknown> }) =>
        section.type === 'about'
          ? { ...section, props: { ...section.props, heading: 'Second edit' } }
          : section,
    );
    const second = await session.agent
      .patch(`/api/projects/${projectId}`)
      .send({ config: secondConfig, snapshot: true })
      .expect(200);
    expect(second.body.version.version).toBe(2);

    const versions = await session.agent.get(`/api/projects/${projectId}/versions`).expect(200);
    expect(versions.body.versions).toHaveLength(2);

    const restoreTarget = versions.body.versions.find(
      (version: { version: number }) => version.version === 1,
    );
    const restored = await session.agent
      .post(`/api/projects/${projectId}/versions/${restoreTarget.id}/restore`)
      .expect(200);

    const about = restored.body.project.config.sections.find(
      (section: { type: string; props: Record<string, unknown> }) => section.type === 'about',
    );
    expect(about.props.heading).toBe('First edit');
  });

  it('deletes projects', async () => {
    const created = await session.agent
      .post('/api/projects')
      .send({ title: 'Delete me' })
      .expect(201);
    await session.agent.delete(`/api/projects/${created.body.project.id}`).expect(204);
    await session.agent.get(`/api/projects/${created.body.project.id}`).expect(404);
  });

  it('exposes the public template gallery', async () => {
    const response = await (
      await import('supertest')
    )
      .default(context.app)
      .get('/api/templates')
      .expect(200);
    const { officialTemplates } = await import('@profileforge/component-library');
    expect(response.body.templates).toHaveLength(officialTemplates.length);
    expect(response.body.templates[0].config.sections.length).toBeGreaterThan(0);
  });
});
