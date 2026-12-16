import {
  defaultTheme,
  projectConfigSchema,
  type ProjectConfig,
  type Section,
  type Theme,
} from '@profileforge/shared';
import { createSection } from './registry';
import { officialTemplates } from './templates';

export interface CreateProjectOptions {
  theme?: Partial<Theme>;
  sections?: Section[];
  templateSlug?: string;
}

/** A sensible starting structure: every section the user is likely to want on day one. */
export function defaultSections(): Section[] {
  return [
    createSection('hero'),
    createSection('about'),
    createSection('techStack'),
    createSection('githubStats', { username: '' }),
    createSection('featuredProjects'),
    createSection('socialLinks'),
    createSection('contact'),
    createSection('footer'),
  ];
}

export function createProjectConfig(
  title = 'Untitled profile',
  options: CreateProjectOptions = {},
): ProjectConfig {
  return projectConfigSchema.parse({
    schemaVersion: 1,
    title: title.trim() || 'Untitled profile',
    theme: { ...defaultTheme, ...options.theme },
    sections: options.sections ?? defaultSections(),
  });
}

/** Clone a template so edits never mutate the shared template object. */
export function configFromTemplate(slug: string, title?: string): ProjectConfig | null {
  const template = officialTemplates.find((entry) => entry.slug === slug);
  if (!template) return null;
  const copy = structuredClone(template.config);
  return projectConfigSchema.parse({
    ...copy,
    title: title?.trim() || template.name,
  });
}

export function cloneConfig(config: ProjectConfig, title?: string): ProjectConfig {
  return projectConfigSchema.parse({
    ...structuredClone(config),
    title: title?.trim() || config.title,
  });
}
