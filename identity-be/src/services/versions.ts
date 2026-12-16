import { Op, type Transaction } from 'sequelize';
import { buildReadme } from '@profileforge/markdown-engine';
import type { AppContext } from '../context';
import type { Project, ProjectVersion } from '../models';

const MAX_VERSIONS = 20;

/** Snapshots are created on explicit saves and publishes, never on autosave keystrokes. */
export async function createVersion(
  context: AppContext,
  project: Project,
  markdown: string,
  transaction?: Transaction,
): Promise<ProjectVersion> {
  const last = await context.models.ProjectVersion.max('version', {
    where: { projectId: project.id },
    transaction,
  });
  const version = Number(last ?? 0) + 1;

  const record = await context.models.ProjectVersion.create(
    {
      projectId: project.id,
      version,
      config: project.config,
      markdown,
    },
    { transaction },
  );

  const keepFrom = version - MAX_VERSIONS + 1;
  if (keepFrom > 1) {
    await context.models.ProjectVersion.destroy({
      where: { projectId: project.id, version: { [Op.lt]: keepFrom } },
      transaction,
    });
  }

  return record;
}

export function renderProjectMarkdown(project: Project, username?: string): string {
  return buildReadme(project.config, { assetMode: 'relative', username }).markdown;
}
