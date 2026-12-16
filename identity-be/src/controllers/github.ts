import type { Request, Response } from 'express';
import type { AppContext } from '../context';
import type { Project } from '../models';
import { asyncHandler } from '../utils/async-handler';
import { ApiError } from '../utils/errors';
import { detectProfileRepository, listRepositories } from '../services/github';
import { previewPublish, publishProject } from '../services/publish';
import { parseInput, projectIdBodySchema, publishBodySchema } from '../utils/validation';
import { currentUser, decryptGitHubToken } from '../middleware/auth';
import { logControllerError, toErrorResponse } from '../utils/http';

async function findOwnedProject(
  context: AppContext,
  req: Request,
  projectId: string,
): Promise<Project> {
  const project = await context.models.Project.findOne({
    where: { id: projectId, userId: currentUser(req).id },
  });
  if (!project) throw ApiError.notFound('Project not found.');
  return project;
}

export function createGitHubControllers(context: AppContext) {
  // desc: list repositories visible to the stored GitHub token
  // method: GET
  // route: /api/github/repos
  // access: Private (GitHub connected)
  const listRepos = asyncHandler(async (req: Request, res: Response) => {
    try {
      const user = currentUser(req);
      const token = decryptGitHubToken(context, user);
      const repos = await listRepositories(token);

      return res.status(200).json({
        repos: repos.map((repo) => ({
          name: repo.name,
          fullName: repo.full_name,
          private: repo.private,
          defaultBranch: repo.default_branch,
          url: repo.html_url,
          isProfileRepo: repo.name.toLowerCase() === user.login.toLowerCase(),
        })),
      });
    } catch (error) {
      logControllerError('GET /api/github/repos', error);
      const { status, body } = toErrorResponse(error);
      return res.status(status).json(body);
    }
  });

  // desc: detect the username/username profile repository
  // method: GET
  // route: /api/github/profile-repo
  // access: Private (GitHub connected)
  const getProfileRepo = asyncHandler(async (req: Request, res: Response) => {
    try {
      const user = currentUser(req);
      const token = decryptGitHubToken(context, user);
      const repo = await detectProfileRepository(token, user.login);

      return res.status(200).json({
        login: user.login,
        repo: repo
          ? {
              name: repo.name,
              fullName: repo.full_name,
              private: repo.private,
              defaultBranch: repo.default_branch,
              url: repo.html_url,
            }
          : null,
        expectedName: user.login,
      });
    } catch (error) {
      logControllerError('GET /api/github/profile-repo', error);
      const { status, body } = toErrorResponse(error);
      return res.status(status).json(body);
    }
  });

  // desc: render the README and inspect the profile repository without writing
  // method: POST
  // route: /api/github/publish/preview
  // body: { projectId }
  // access: Private (GitHub connected)
  const previewPublishHandler = asyncHandler(async (req: Request, res: Response) => {
    try {
      const user = currentUser(req);
      const input = parseInput(projectIdBodySchema, req.body, 'publish request');
      const project = await findOwnedProject(context, req, input.projectId);
      const token = decryptGitHubToken(context, user);
      const preview = await previewPublish({ user, project, token });

      return res.status(200).json({ preview });
    } catch (error) {
      logControllerError('POST /api/github/publish/preview', error);
      const { status, body } = toErrorResponse(error);
      return res.status(status).json(body);
    }
  });

  // desc: commit generated assets and README.md to the profile repository
  // method: POST
  // route: /api/github/publish
  // body: { projectId, confirmOverwrite?, commitMessage? }
  // access: Private (GitHub connected)
  const publishHandler = asyncHandler(async (req: Request, res: Response) => {
    try {
      const user = currentUser(req);
      const input = parseInput(publishBodySchema, req.body, 'publish request');
      const project = await findOwnedProject(context, req, input.projectId);
      const token = decryptGitHubToken(context, user);
      const result = await publishProject(
        context,
        { user, project, token },
        { confirmOverwrite: input.confirmOverwrite, commitMessage: input.commitMessage },
      );

      return res.status(200).json({ result });
    } catch (error) {
      logControllerError('POST /api/github/publish', error);
      const { status, body } = toErrorResponse(error);
      return res.status(status).json(body);
    }
  });

  return { listRepos, getProfileRepo, previewPublishHandler, publishHandler };
}
