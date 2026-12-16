import type { Request, Response } from 'express';
import { randomId, type ProjectConfig } from '@profileforge/shared';
import { configFromTemplate, createProjectConfig } from '@profileforge/component-library';
import type { AppContext } from '../context';
import type { Project } from '../models';
import { asyncHandler } from '../utils/async-handler';
import { ApiError } from '../utils/errors';
import { toProjectDTO, toProjectSummary } from '../utils/serializers';
import {
  clampTitle,
  createProjectBodySchema,
  idParamSchema,
  normalizeProjectConfig,
  parseInput,
  updateProjectBodySchema,
  versionParamSchema,
} from '../utils/validation';
import { createVersion, renderProjectMarkdown } from '../services/versions';
import { currentUser } from '../middleware/auth';
import { logControllerError, toErrorResponse } from '../utils/http';

async function findOwnedProject(
  context: AppContext,
  req: Request,
  projectId: string,
): Promise<Project> {
  const project = await context.models.Project.findOne({
    where: { id: projectId, userId: currentUser(req).id },
  });
  // A 404 (not 403) avoids leaking the existence of other users' projects.
  if (!project) throw ApiError.notFound('Project not found.');
  return project;
}

export function createProjectControllers(context: AppContext) {
  const { models } = context;

  // desc: list the signed-in user's projects
  // method: GET
  // route: /api/projects
  // access: Private
  const listProjects = asyncHandler(async (req: Request, res: Response) => {
    try {
      const projects = await models.Project.findAll({
        where: { userId: currentUser(req).id },
        order: [['updatedAt', 'DESC']],
        limit: 100,
      });
      return res.status(200).json({ projects: projects.map(toProjectSummary) });
    } catch (error) {
      logControllerError('GET /api/projects', error);
      const { status, body } = toErrorResponse(error);
      return res.status(status).json(body);
    }
  });

  // desc: create a project from a template, an explicit config or the defaults
  // method: POST
  // route: /api/projects
  // body: { title?, templateSlug?, config? }
  // access: Private
  const createProject = asyncHandler(async (req: Request, res: Response) => {
    try {
      const user = currentUser(req);
      const input = parseInput(createProjectBodySchema, req.body, 'project');

      let config: ProjectConfig;
      let templateSlug: string | null = null;

      if (input.config !== undefined) {
        config = normalizeProjectConfig(input.config);
      } else if (input.templateSlug) {
        const fromTemplate = configFromTemplate(input.templateSlug, input.title);
        if (!fromTemplate) throw ApiError.validation('Unknown template.');
        config = normalizeProjectConfig(fromTemplate);
        templateSlug = input.templateSlug;
      } else {
        config = createProjectConfig(input.title || 'Untitled profile');
      }

      if (input.title) {
        config = normalizeProjectConfig({ ...config, title: clampTitle(input.title) });
      }

      const project = await models.Project.create({
        userId: user.id,
        title: config.title,
        config,
        templateSlug,
        publishStatus: 'draft',
      });

      return res.status(201).json({ project: toProjectDTO(project) });
    } catch (error) {
      logControllerError('POST /api/projects', error);
      const { status, body } = toErrorResponse(error);
      return res.status(status).json(body);
    }
  });

  // desc: read one project owned by the signed-in user
  // method: GET
  // route: /api/projects/:id
  // access: Private
  const getProject = asyncHandler(async (req: Request, res: Response) => {
    try {
      const { id } = parseInput(idParamSchema, req.params, 'project id');
      const project = await findOwnedProject(context, req, id);
      return res.status(200).json({ project: toProjectDTO(project) });
    } catch (error) {
      logControllerError('GET /api/projects/:id', error);
      const { status, body } = toErrorResponse(error);
      return res.status(status).json(body);
    }
  });

  // desc: update a project config and optionally snapshot it
  // method: PATCH
  // route: /api/projects/:id
  // body: { title?, config?, snapshot? }
  // access: Private
  const updateProject = asyncHandler(async (req: Request, res: Response) => {
    try {
      const user = currentUser(req);
      const { id } = parseInput(idParamSchema, req.params, 'project id');
      const input = parseInput(updateProjectBodySchema, req.body, 'project update');
      const project = await findOwnedProject(context, req, id);

      let config: ProjectConfig =
        input.config !== undefined
          ? normalizeProjectConfig(input.config)
          : (project.config as ProjectConfig);

      if (input.title) {
        config = normalizeProjectConfig({ ...config, title: clampTitle(input.title) });
      }

      project.set({ title: config.title, config });
      await project.save();

      if (input.snapshot) {
        const version = await createVersion(
          context,
          project,
          renderProjectMarkdown(project, user.login),
        );
        return res.status(200).json({
          project: toProjectDTO(project),
          version: {
            id: version.id,
            version: version.version,
            createdAt: version.createdAt.toISOString(),
          },
        });
      }

      return res.status(200).json({ project: toProjectDTO(project) });
    } catch (error) {
      logControllerError('PATCH /api/projects/:id', error);
      const { status, body } = toErrorResponse(error);
      return res.status(status).json(body);
    }
  });

  // desc: delete a project and its versions/assets
  // method: DELETE
  // route: /api/projects/:id
  // access: Private
  const deleteProject = asyncHandler(async (req: Request, res: Response) => {
    try {
      const { id } = parseInput(idParamSchema, req.params, 'project id');
      const project = await findOwnedProject(context, req, id);
      await project.destroy();
      return res.status(204).end();
    } catch (error) {
      logControllerError('DELETE /api/projects/:id', error);
      const { status, body } = toErrorResponse(error);
      return res.status(status).json(body);
    }
  });

  // desc: duplicate a project with fresh section ids
  // method: POST
  // route: /api/projects/:id/duplicate
  // access: Private
  const duplicateProject = asyncHandler(async (req: Request, res: Response) => {
    try {
      const user = currentUser(req);
      const { id } = parseInput(idParamSchema, req.params, 'project id');
      const project = await findOwnedProject(context, req, id);

      const sections = project.config.sections.map((section) => ({
        ...section,
        id: randomId(),
        props: structuredClone(section.props),
      })) as ProjectConfig['sections'];

      const config = normalizeProjectConfig({
        ...project.config,
        title: clampTitle(`${project.title} copy`),
        sections,
      });

      const copy = await models.Project.create({
        userId: user.id,
        title: config.title,
        config,
        templateSlug: project.templateSlug,
        publishStatus: 'draft',
      });

      return res.status(201).json({ project: toProjectDTO(copy) });
    } catch (error) {
      logControllerError('POST /api/projects/:id/duplicate', error);
      const { status, body } = toErrorResponse(error);
      return res.status(status).json(body);
    }
  });

  // desc: list the retained version history of a project
  // method: GET
  // route: /api/projects/:id/versions
  // access: Private
  const listVersions = asyncHandler(async (req: Request, res: Response) => {
    try {
      const { id } = parseInput(idParamSchema, req.params, 'project id');
      const project = await findOwnedProject(context, req, id);
      const versions = await models.ProjectVersion.findAll({
        where: { projectId: project.id },
        attributes: ['id', 'version', 'createdAt'],
        order: [['version', 'DESC']],
        limit: 20,
      });

      return res.status(200).json({
        versions: versions.map((version) => ({
          id: version.id,
          version: version.version,
          createdAt: version.createdAt.toISOString(),
        })),
      });
    } catch (error) {
      logControllerError('GET /api/projects/:id/versions', error);
      const { status, body } = toErrorResponse(error);
      return res.status(status).json(body);
    }
  });

  // desc: snapshot the current project immediately
  // method: POST
  // route: /api/projects/:id/versions
  // access: Private
  const createProjectVersion = asyncHandler(async (req: Request, res: Response) => {
    try {
      const user = currentUser(req);
      const { id } = parseInput(idParamSchema, req.params, 'project id');
      const project = await findOwnedProject(context, req, id);
      const version = await createVersion(
        context,
        project,
        renderProjectMarkdown(project, user.login),
      );

      return res.status(201).json({
        version: {
          id: version.id,
          version: version.version,
          createdAt: version.createdAt.toISOString(),
        },
      });
    } catch (error) {
      logControllerError('POST /api/projects/:id/versions', error);
      const { status, body } = toErrorResponse(error);
      return res.status(status).json(body);
    }
  });

  // desc: restore a project config from a snapshot
  // method: POST
  // route: /api/projects/:id/versions/:versionId/restore
  // access: Private
  const restoreVersion = asyncHandler(async (req: Request, res: Response) => {
    try {
      const { id, versionId } = parseInput(versionParamSchema, req.params, 'version');
      const project = await findOwnedProject(context, req, id);
      const version = await models.ProjectVersion.findOne({
        where: { id: versionId, projectId: project.id },
      });
      if (!version) throw ApiError.notFound('Version not found.');

      const config = normalizeProjectConfig(version.config);
      project.set({ title: config.title, config, publishStatus: 'draft' });
      await project.save();

      return res.status(200).json({ project: toProjectDTO(project) });
    } catch (error) {
      logControllerError('POST /api/projects/:id/versions/:versionId/restore', error);
      const { status, body } = toErrorResponse(error);
      return res.status(status).json(body);
    }
  });

  return {
    listProjects,
    createProject,
    getProject,
    updateProject,
    deleteProject,
    duplicateProject,
    listVersions,
    createProjectVersion,
    restoreVersion,
  };
}
