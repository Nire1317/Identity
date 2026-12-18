import type { AppContext } from '../context';
import type { Project } from '../models';
import { ApiError } from '../utils/errors';

/** Load a project only if `userId` owns it. */
export async function findOwnedProject(
  context: AppContext,
  userId: string,
  projectId: string,
): Promise<Project> {
  const project = await context.models.Project.findOne({ where: { id: projectId, userId } });
  // A 404 (not 403) avoids leaking the existence of other users' projects.
  if (!project) throw ApiError.notFound('Project not found.');
  return project;
}
