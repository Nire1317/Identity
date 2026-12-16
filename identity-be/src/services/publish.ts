import { Op } from 'sequelize';
import { buildReadme } from '@profileforge/markdown-engine';
import {
  BRAND,
  type PublishPreviewDTO,
  type PublishResultDTO,
  type PublishTarget,
} from '@profileforge/shared';
import type { AppContext } from '../context';
import type { Project, User } from '../models';
import { ApiError } from '../utils/errors';
import { detectProfileRepository, decodeFileContent, getFile, putFile } from './github';
import { toProjectDTO } from '../utils/serializers';
import { createVersion } from './versions';

export const README_PATH = 'README.md';

export interface PublishActor {
  user: User;
  project: Project;
  token: string;
}

interface ResolvedTarget {
  target: PublishTarget;
  assetsBaseUrl: string;
  isPrivate: boolean;
}

function sanitizeCommitMessage(value: string | undefined, fallback: string): string {
  const clean = (value ?? '')
    .replace(/[\r\n]+/g, ' ')
    .trim()
    .slice(0, 180);
  return clean || fallback;
}

async function resolveTarget(actor: PublishActor): Promise<ResolvedTarget> {
  const owner = actor.user.login;
  const repo = actor.user.login;
  const repository = await detectProfileRepository(actor.token, owner);

  if (!repository) {
    throw new ApiError(
      409,
      'PROFILE_REPO_MISSING',
      `The profile repository ${owner}/${repo} does not exist yet. Create it on GitHub, then publish again.`,
      {
        createUrl: `https://github.com/new?name=${encodeURIComponent(repo)}&description=${encodeURIComponent('My profile README')}&visibility=public`,
      },
    );
  }

  if (repository.permissions && repository.permissions.push === false) {
    throw new ApiError(
      403,
      'GITHUB_FORBIDDEN',
      `Your GitHub authorization cannot write to ${owner}/${repo}. Reconnect GitHub and grant the public_repo scope.`,
    );
  }

  return {
    target: {
      owner,
      repo,
      branch: repository.default_branch || 'main',
      path: README_PATH,
    },
    assetsBaseUrl: `https://raw.githubusercontent.com/${owner}/${repo}/${repository.default_branch || 'main'}`,
    isPrivate: repository.private,
  };
}

function generate(actor: PublishActor, assetsBaseUrl: string): ReturnType<typeof buildReadme> {
  const result = buildReadme(actor.project.config, {
    assetMode: 'url',
    assetBaseUrl: assetsBaseUrl,
    username: actor.user.login,
  });
  if (result.errors.length > 0) {
    throw ApiError.validation('The generated README failed validation.', {
      errors: result.errors,
    });
  }
  return result;
}

export async function previewPublish(actor: PublishActor): Promise<PublishPreviewDTO> {
  const { target, assetsBaseUrl, isPrivate } = await resolveTarget(actor);
  const built = generate(actor, assetsBaseUrl);
  const existingFile = await getFile(
    actor.token,
    target.owner,
    target.repo,
    target.path,
    target.branch,
  );

  const warnings = [...built.warnings];
  if (existingFile?.type === 'file') {
    warnings.push(
      'An existing README.md was found. It will only be replaced after you tick the confirmation checkbox.',
    );
  }
  if (isPrivate) {
    warnings.push(
      'Your profile repository is private. A profile README is only visible when the repository is public.',
    );
  }
  warnings.push(
    'GitHub caches README images for a few minutes. Generated SVGs may take a moment to refresh.',
  );

  return {
    markdown: built.markdown,
    assets: built.assets.map((asset) => ({ filename: asset.filename, content: asset.content })),
    target,
    existing: {
      exists: existingFile?.type === 'file',
      sha: existingFile?.sha ?? null,
      size: existingFile?.size ?? null,
    },
    existingPreview:
      existingFile?.type === 'file' ? decodeFileContent(existingFile).slice(0, 4000) : null,
    warnings,
    assetsBaseUrl,
  };
}

export interface PublishOptions {
  confirmOverwrite: boolean;
  commitMessage?: string;
}

/**
 * Publishing is a two-step flow on purpose:
 * 1. `previewPublish` reads the current README (sha) and renders exactly what will be written.
 * 2. `publishProject` refuses to touch an existing README unless `confirmOverwrite` is true,
 *    then re-reads the sha so a concurrent GitHub edit cannot be silently clobbered.
 */
export async function publishProject(
  context: AppContext,
  actor: PublishActor,
  options: PublishOptions,
): Promise<PublishResultDTO> {
  const preview = await previewPublish(actor);

  if (preview.existing.exists && !options.confirmOverwrite) {
    throw new ApiError(
      409,
      'CONFIRMATION_REQUIRED',
      'README.md already exists. Preview the generated file and confirm before overwriting it.',
      {
        requiresConfirmation: true,
        existing: preview.existing,
        target: preview.target,
      },
    );
  }

  const { target } = preview;
  const writeResults: Array<{
    filename: string;
    sha: string;
    publishedUrl: string;
    content: string;
  }> = [];

  for (const asset of preview.assets) {
    const existingAsset = await getFile(
      actor.token,
      target.owner,
      target.repo,
      asset.filename,
      target.branch,
    );
    const write = await putFile(actor.token, target.owner, target.repo, asset.filename, {
      message: sanitizeCommitMessage(
        options.commitMessage,
        `chore: update ${BRAND.name} assets (${asset.filename.split('/').pop() ?? asset.filename})`,
      ),
      content: asset.content,
      sha: existingAsset?.sha ?? null,
      branch: target.branch,
    });
    writeResults.push({
      filename: asset.filename,
      sha: write.content?.sha ?? existingAsset?.sha ?? '',
      publishedUrl: `${preview.assetsBaseUrl}/${asset.filename}`,
      content: asset.content,
    });
  }

  // Re-read immediately before writing so previews can never overwrite unseen changes.
  const current = await getFile(actor.token, target.owner, target.repo, target.path, target.branch);
  const currentSha = current?.sha ?? null;
  if (currentSha !== preview.existing.sha) {
    throw new ApiError(
      409,
      'GITHUB_CONFLICT',
      'README.md changed on GitHub after this preview was generated. Refresh the preview and confirm again.',
      { requiresConfirmation: true, existing: { sha: currentSha } },
    );
  }
  if (currentSha && !options.confirmOverwrite) {
    throw new ApiError(
      409,
      'CONFIRMATION_REQUIRED',
      'README.md already exists. Confirm before overwriting it.',
      { requiresConfirmation: true, existing: preview.existing },
    );
  }

  const write = await putFile(actor.token, target.owner, target.repo, target.path, {
    message: sanitizeCommitMessage(
      options.commitMessage,
      'docs: update profile README with Identity',
    ),
    content: preview.markdown,
    sha: currentSha,
    branch: target.branch,
  });

  const publishedUrl =
    write.content?.html_url ??
    `https://github.com/${target.owner}/${target.repo}/blob/${target.branch}/${target.path}`;

  const result = await context.sequelize.transaction(async (transaction) => {
    await actor.project.update(
      {
        publishStatus: 'published',
        publishedAt: new Date(),
        publishedRepo: `${target.owner}/${target.repo}`,
        publishedPath: target.path,
        publishedUrl,
        publishedSha: write.content?.sha ?? currentSha,
      },
      { transaction },
    );

    if (writeResults.length > 0) {
      await context.models.Asset.destroy({
        where: {
          projectId: actor.project.id,
          filename: { [Op.notIn]: writeResults.map((asset) => asset.filename) },
        },
        transaction,
      });
    }

    for (const asset of writeResults) {
      const existingRecord = await context.models.Asset.findOne({
        where: { projectId: actor.project.id, filename: asset.filename },
        transaction,
      });
      const payload = {
        projectId: actor.project.id,
        kind: 'svg',
        filename: asset.filename,
        content: asset.content,
        sha: asset.sha || null,
        publishedUrl: asset.publishedUrl,
      };
      if (existingRecord) await existingRecord.update(payload, { transaction });
      else await context.models.Asset.create(payload, { transaction });
    }

    await createVersion(context, actor.project, preview.markdown, transaction);

    return toProjectDTO(actor.project);
  });

  return {
    project: result,
    commitSha: write.commit.sha,
    commitUrl: write.commit.html_url,
    target,
    publishedUrl,
    updated: Boolean(currentSha),
  };
}
