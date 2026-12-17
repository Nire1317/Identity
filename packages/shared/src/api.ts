import type { ProjectConfig, SectionType } from './types';

/** Serializable user shape. Never includes GitHub tokens. */
export interface PublicUser {
  id: string;
  login: string;
  name: string;
  avatarUrl: string;
  email: string;
  connected: boolean;
  connectedAt: string | null;
  tokenScopes: string[];
}

export type PublishStatus = 'draft' | 'published' | 'failed';

export interface ProjectSummary {
  id: string;
  title: string;
  publishStatus: PublishStatus;
  publishedAt: string | null;
  publishedRepo: string | null;
  publishedPath: string | null;
  publishedUrl: string | null;
  templateSlug: string | null;
  sectionCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectDTO extends ProjectSummary {
  config: ProjectConfig;
}

export interface ProjectVersionDTO {
  id: string;
  projectId: string;
  version: number;
  markdown: string;
  createdAt: string;
}

export interface TemplateDTO {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  tags: string[];
  accent: string;
  sections: SectionType[];
  isOfficial: boolean;
  author: string;
  config: ProjectConfig;
}

export interface GitHubRepoDTO {
  name: string;
  fullName: string;
  private: boolean;
  defaultBranch: string;
  url: string;
  isProfileRepo: boolean;
}

export interface PublishAsset {
  filename: string;
  content: string;
}

export interface PublishTarget {
  owner: string;
  repo: string;
  branch: string;
  path: string;
}

export interface PublishPreviewDTO {
  markdown: string;
  assets: PublishAsset[];
  target: PublishTarget;
  existing: {
    exists: boolean;
    sha: string | null;
    size: number | null;
  };
  /** First few thousand characters of the README that would be replaced. */
  existingPreview: string | null;
  warnings: string[];
  assetsBaseUrl: string;
}

export interface PublishResultDTO {
  project: ProjectDTO;
  commitSha: string;
  commitUrl: string;
  target: PublishTarget;
  publishedUrl: string;
  updated: boolean;
}

export interface SessionDTO {
  authenticated: boolean;
  user: PublicUser | null;
  githubOAuthConfigured: boolean;
  devAuthEnabled: boolean;
}

/**
 * A GitHub account that finished OAuth but is not linked yet. The user must confirm it on
 * the connect page before Identity stores the token. Never includes the token itself.
 */
export interface PendingGitHubConnectionDTO {
  login: string;
  name: string;
  email: string;
  avatarUrl: string;
  scopes: string[];
  expiresAt: string;
  /** Login of the account signed in right now, if any; confirming switches to `login`. */
  currentLogin: string | null;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export const API_ERROR_CODES = {
  unauthenticated: 'UNAUTHENTICATED',
  forbidden: 'FORBIDDEN',
  notFound: 'NOT_FOUND',
  validation: 'VALIDATION_ERROR',
  githubNotConnected: 'GITHUB_NOT_CONNECTED',
  githubError: 'GITHUB_ERROR',
  conflict: 'CONFLICT',
  rateLimited: 'RATE_LIMITED',
  internal: 'INTERNAL_ERROR',
} as const;
