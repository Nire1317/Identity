import type {
  ProjectConfig,
  ProjectDTO,
  ProjectSummary,
  PublicUser,
  PublishStatus,
  TemplateDTO,
} from '@profileforge/shared';
import type { Project, Template, User } from '../models';

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    login: user.login,
    name: user.name ?? '',
    avatarUrl: user.avatarUrl ?? '',
    email: user.email ?? '',
    connected: Boolean(user.accessTokenEnc),
    connectedAt: user.connectedAt ? user.connectedAt.toISOString() : null,
    tokenScopes: user.tokenScopes ?? [],
  };
}

export function toProjectSummary(project: Project): ProjectSummary {
  const config = project.config as unknown as ProjectConfig;
  return {
    id: project.id,
    title: project.title,
    publishStatus: (project.publishStatus as PublishStatus | undefined) ?? 'draft',
    publishedAt: project.publishedAt ? project.publishedAt.toISOString() : null,
    publishedRepo: project.publishedRepo,
    publishedPath: project.publishedPath,
    publishedUrl: project.publishedUrl,
    templateSlug: project.templateSlug,
    sectionCount: Array.isArray(config?.sections) ? config.sections.length : 0,
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
  };
}

export function toProjectDTO(project: Project): ProjectDTO {
  return {
    ...toProjectSummary(project),
    config: project.config as unknown as ProjectConfig,
  };
}

export function toTemplateDTO(template: Template): TemplateDTO {
  const config = template.config as unknown as ProjectConfig;
  return {
    id: template.id,
    slug: template.slug,
    name: template.name,
    description: template.description,
    category: template.category,
    tags: template.tags ?? [],
    accent: template.accent,
    sections: config.sections.map((section) => section.type),
    isOfficial: template.isOfficial,
    author: template.author,
    config,
  };
}
