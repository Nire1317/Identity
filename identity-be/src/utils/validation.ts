import { z } from 'zod';
import { parseProjectConfig, randomId, type ProjectConfig } from '@profileforge/shared';
import { ApiError } from './errors';

export const createProjectBodySchema = z
  .object({
    title: z.string().trim().min(1).max(120).optional(),
    templateSlug: z.string().trim().min(1).max(80).optional(),
    config: z.unknown().optional(),
  })
  .strict();

export const updateProjectBodySchema = z
  .object({
    title: z.string().trim().min(1).max(120).optional(),
    config: z.unknown().optional(),
    snapshot: z.boolean().optional(),
  })
  .strict();

export const projectIdBodySchema = z.object({ projectId: z.string().uuid() }).strict();

export const publishBodySchema = z
  .object({
    projectId: z.string().uuid(),
    confirmOverwrite: z.boolean().default(false),
    commitMessage: z.string().trim().max(180).optional(),
  })
  .strict();

export const idParamSchema = z.object({ id: z.string().uuid() });

export const versionParamSchema = z.object({
  id: z.string().uuid(),
  versionId: z.string().uuid(),
});

export function parseInput<S extends z.ZodTypeAny>(
  schema: S,
  input: unknown,
  label = 'request',
): z.infer<S> {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw ApiError.validation(`Invalid ${label}.`, {
      issues: result.error.issues.map((issue) => ({
        path: issue.path.join('.') || '(root)',
        message: issue.message,
      })),
    });
  }
  return result.data as z.infer<S>;
}

/**
 * Validates an untrusted project config and guarantees unique section ids, which asset
 * filenames depend on. Invalid input produces a 422 instead of a silent fallback.
 */
export function normalizeProjectConfig(input: unknown): ProjectConfig {
  let config: ProjectConfig;
  try {
    config = parseProjectConfig(input);
  } catch (error) {
    throw ApiError.validation(
      error instanceof Error ? error.message : 'Project configuration is invalid.',
    );
  }

  const seen = new Set<string>();
  const sections = config.sections.map((section) => {
    let id = section.id;
    while (seen.has(id)) id = randomId();
    seen.add(id);
    return id === section.id ? section : { ...section, id };
  });

  return { ...config, sections };
}

export function clampTitle(title: string): string {
  return title.trim().slice(0, 120);
}
