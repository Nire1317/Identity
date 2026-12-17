import type {
  ApiErrorBody,
  GitHubRepoDTO,
  PendingGitHubConnectionDTO,
  ProjectConfig,
  ProjectDTO,
  ProjectSummary,
  PublicUser,
  PublishPreviewDTO,
  PublishResultDTO,
  SessionDTO,
  TemplateDTO,
} from '@profileforge/shared';

const BASE_URL = (import.meta.env.VITE_API_URL ?? '/api').replace(/\/+$/, '');

export class ApiRequestError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }

  /** True when the request failed because the session expired. */
  get isUnauthenticated(): boolean {
    return this.status === 401;
  }

  get detailRecord(): Record<string, unknown> {
    return typeof this.details === 'object' && this.details !== null
      ? (this.details as Record<string, unknown>)
      : {};
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method: options.method ?? 'GET',
      credentials: 'include',
      headers: options.body === undefined ? {} : { 'Content-Type': 'application/json' },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiRequestError(
      0,
      'NETWORK_ERROR',
      'Could not reach the Identity API. Check that the server is running.',
    );
  }

  if (response.status === 204) return undefined as T;

  const text = await response.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text) as unknown;
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const body = payload as ApiErrorBody | null;
    throw new ApiRequestError(
      response.status,
      body?.error?.code ?? 'UNKNOWN_ERROR',
      body?.error?.message ?? `Request failed with status ${response.status}.`,
      body?.error?.details,
    );
  }

  return payload as T;
}

export interface VersionSummary {
  id: string;
  version: number;
  createdAt: string;
}

export interface ProjectUpdatePayload {
  title?: string;
  config?: ProjectConfig;
  snapshot?: boolean;
}

export interface ProjectUpdateResponse {
  project: ProjectDTO;
  version?: VersionSummary;
}

export const api = {
  /* --- session ------------------------------------------------------------------------- */

  getSession(signal?: AbortSignal): Promise<SessionDTO> {
    return request<SessionDTO>('/auth/session', { signal });
  },

  logout(): Promise<{ ok: boolean }> {
    return request<{ ok: boolean }>('/auth/logout', { method: 'POST' });
  },

  devLogin(): Promise<SessionDTO> {
    return request<SessionDTO>('/auth/dev', { method: 'POST' });
  },

  disconnectGitHub(): Promise<{ user: PublicUser }> {
    return request<{ user: PublicUser }>('/auth/github', { method: 'DELETE' });
  },

  /** Full-page OAuth start; the API redirects back to /connect/github for confirmation. */
  githubLoginUrl(): string {
    return `${BASE_URL}/auth/github`;
  },

  getPendingGitHub(signal?: AbortSignal): Promise<{ pending: PendingGitHubConnectionDTO }> {
    return request<{ pending: PendingGitHubConnectionDTO }>('/auth/github/pending', { signal });
  },

  confirmGitHub(): Promise<SessionDTO> {
    return request<SessionDTO>('/auth/github/confirm', {
      method: 'POST',
      body: { confirm: true },
    });
  },

  cancelGitHub(): Promise<{ ok: boolean }> {
    return request<{ ok: boolean }>('/auth/github/cancel', { method: 'POST' });
  },

  /* --- projects ------------------------------------------------------------------------ */

  listProjects(signal?: AbortSignal): Promise<{ projects: ProjectSummary[] }> {
    return request<{ projects: ProjectSummary[] }>('/projects', { signal });
  },

  createProject(input: {
    title?: string;
    templateSlug?: string;
    config?: ProjectConfig;
  }): Promise<{ project: ProjectDTO }> {
    return request<{ project: ProjectDTO }>('/projects', { method: 'POST', body: input });
  },

  getProject(id: string, signal?: AbortSignal): Promise<{ project: ProjectDTO }> {
    return request<{ project: ProjectDTO }>(`/projects/${id}`, { signal });
  },

  updateProject(id: string, payload: ProjectUpdatePayload): Promise<ProjectUpdateResponse> {
    return request<ProjectUpdateResponse>(`/projects/${id}`, { method: 'PATCH', body: payload });
  },

  deleteProject(id: string): Promise<void> {
    return request<void>(`/projects/${id}`, { method: 'DELETE' });
  },

  duplicateProject(id: string): Promise<{ project: ProjectDTO }> {
    return request<{ project: ProjectDTO }>(`/projects/${id}/duplicate`, { method: 'POST' });
  },

  listVersions(id: string, signal?: AbortSignal): Promise<{ versions: VersionSummary[] }> {
    return request<{ versions: VersionSummary[] }>(`/projects/${id}/versions`, { signal });
  },

  createVersion(id: string): Promise<{ version: VersionSummary }> {
    return request<{ version: VersionSummary }>(`/projects/${id}/versions`, { method: 'POST' });
  },

  restoreVersion(id: string, versionId: string): Promise<{ project: ProjectDTO }> {
    return request<{ project: ProjectDTO }>(`/projects/${id}/versions/${versionId}/restore`, {
      method: 'POST',
    });
  },

  /* --- templates ----------------------------------------------------------------------- */

  listTemplates(signal?: AbortSignal): Promise<{ templates: TemplateDTO[] }> {
    return request<{ templates: TemplateDTO[] }>('/templates', { signal });
  },

  /* --- GitHub publishing --------------------------------------------------------------- */

  listRepositories(signal?: AbortSignal): Promise<{ repos: GitHubRepoDTO[] }> {
    return request<{ repos: GitHubRepoDTO[] }>('/github/repos', { signal });
  },

  getProfileRepository(signal?: AbortSignal): Promise<{
    login: string;
    repo: {
      name: string;
      fullName: string;
      private: boolean;
      defaultBranch: string;
      url: string;
    } | null;
    expectedName: string;
  }> {
    return request('/github/profile-repo', { signal });
  },

  previewPublish(projectId: string): Promise<{ preview: PublishPreviewDTO }> {
    return request<{ preview: PublishPreviewDTO }>('/github/publish/preview', {
      method: 'POST',
      body: { projectId },
    });
  },

  publish(input: {
    projectId: string;
    confirmOverwrite: boolean;
    commitMessage?: string;
  }): Promise<{ result: PublishResultDTO }> {
    return request<{ result: PublishResultDTO }>('/github/publish', {
      method: 'POST',
      body: input,
    });
  },
};

export function errorMessage(error: unknown): string {
  if (error instanceof ApiRequestError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Something went wrong. Please try again.';
}
