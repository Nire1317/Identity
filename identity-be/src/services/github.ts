import { BRAND } from '@profileforge/shared';
import type { GitHubAppConfig } from '../config';

const API_BASE = 'https://api.github.com';
const USER_AGENT = `${BRAND.name}/0.1 (+${BRAND.url})`;

export class GitHubApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly documentationUrl?: string,
  ) {
    super(message);
    this.name = 'GitHubApiError';
  }
}

export interface GitHubUser {
  id: number;
  login: string;
  name: string | null;
  email: string | null;
  avatar_url: string;
}

export interface GitHubRepo {
  name: string;
  full_name: string;
  private: boolean;
  default_branch: string;
  html_url: string;
  owner: { login: string };
  permissions?: { admin: boolean; push: boolean; pull: boolean };
}

export interface GitHubFile {
  type: string;
  sha: string;
  size: number;
  content?: string;
  encoding?: string;
  html_url?: string;
}

export interface GitHubWriteResult {
  content: { sha: string; html_url: string } | null;
  commit: { sha: string; html_url: string };
}

interface RequestOptions {
  method?: 'GET' | 'PUT' | 'POST' | 'DELETE';
  body?: unknown;
  allow404?: boolean;
  accept?: string;
}

function encodePath(path: string): string {
  return path
    .split('/')
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

async function apiRequest<T>(
  token: string,
  path: string,
  options: RequestOptions = {},
): Promise<T | null> {
  const response = await fetch(`${API_BASE}${path}`, {
    method: options.method ?? 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: options.accept ?? 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': USER_AGENT,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  if (response.status === 404 && options.allow404) return null;

  if (!response.ok) {
    const remaining = response.headers.get('x-ratelimit-remaining');
    const raw = (await response.json().catch(() => null)) as {
      message?: string;
      documentation_url?: string;
    } | null;
    const message = raw?.message ?? `GitHub request failed with status ${response.status}.`;
    const rateLimited = response.status === 429 || remaining === '0';
    const code =
      response.status === 401
        ? 'GITHUB_UNAUTHORIZED'
        : rateLimited
          ? 'GITHUB_RATE_LIMITED'
          : response.status === 403
            ? 'GITHUB_FORBIDDEN'
            : response.status === 404
              ? 'GITHUB_NOT_FOUND'
              : response.status === 409
                ? 'GITHUB_CONFLICT'
                : response.status === 422
                  ? 'GITHUB_VALIDATION'
                  : 'GITHUB_ERROR';

    const hint =
      response.status === 401
        ? ' Reconnect your GitHub account.'
        : rateLimited
          ? ' GitHub rate limit reached; try again later.'
          : response.status === 403
            ? ' Check that your token still has permission to write to this repository.'
            : '';
    throw new GitHubApiError(response.status, code, `${message}${hint}`, raw?.documentation_url);
  }

  if (response.status === 204) return null;
  return (await response.json()) as T;
}

export function buildAuthorizeUrl(github: GitHubAppConfig, state: string): string {
  const params = new URLSearchParams({
    client_id: github.clientId,
    redirect_uri: github.callbackUrl,
    scope: github.scopes.join(' '),
    state,
    allow_signup: 'true',
    // Always show GitHub's account picker, even when the app was authorized before.
    prompt: 'select_account',
  });
  return `https://github.com/login/oauth/authorize?${params.toString()}`;
}

/**
 * Revoke a single OAuth token (used when the user cancels a pending connection).
 * Best effort: failures are logged and ignored because the token is discarded anyway.
 */
/** Revoke an OAuth token. An already-revoked token (404) counts as success. */
export async function revokeOAuthToken(github: GitHubAppConfig, token: string): Promise<void> {
  const basic = Buffer.from(`${github.clientId}:${github.clientSecret}`).toString('base64');
  const response = await fetch(`${API_BASE}/applications/${github.clientId}/token`, {
    method: 'DELETE',
    headers: {
      Authorization: `Basic ${basic}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
      'User-Agent': USER_AGENT,
    },
    body: JSON.stringify({ access_token: token }),
  });
  if (!response.ok && response.status !== 404) {
    throw new GitHubApiError(
      response.status,
      'GITHUB_ERROR',
      `GitHub token revocation returned ${response.status}.`,
    );
  }
}

export interface OAuthExchangeResult {
  accessToken: string;
  scopes: string[];
}

export async function exchangeOAuthCode(
  github: GitHubAppConfig,
  code: string,
): Promise<OAuthExchangeResult> {
  const response = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'User-Agent': USER_AGENT,
    },
    body: JSON.stringify({
      client_id: github.clientId,
      client_secret: github.clientSecret,
      code,
      redirect_uri: github.callbackUrl,
    }),
  });

  const data = (await response.json().catch(() => null)) as {
    access_token?: string;
    scope?: string;
    error?: string;
    error_description?: string;
  } | null;

  if (!response.ok || !data?.access_token) {
    throw new GitHubApiError(
      400,
      'GITHUB_OAUTH_FAILED',
      data?.error_description ||
        data?.error ||
        'GitHub did not return an access token. Check the OAuth app configuration.',
    );
  }

  return {
    accessToken: data.access_token,
    scopes: (data.scope ?? '')
      .split(/[ ,]+/)
      .map((scope) => scope.trim())
      .filter(Boolean),
  };
}

export async function fetchAuthenticatedUser(token: string): Promise<GitHubUser> {
  const user = await apiRequest<GitHubUser>(token, '/user');
  if (!user) throw new GitHubApiError(502, 'GITHUB_ERROR', 'GitHub returned an empty profile.');
  return user;
}

export async function fetchPrimaryEmail(token: string): Promise<string | null> {
  const emails = await apiRequest<Array<{ email: string; primary: boolean; verified: boolean }>>(
    token,
    '/user/emails?per_page=100',
    { allow404: true },
  );
  if (!emails) return null;
  const primary = emails.find((email) => email.primary && email.verified);
  return primary?.email ?? emails.find((email) => email.verified)?.email ?? null;
}

export async function listRepositories(token: string): Promise<GitHubRepo[]> {
  const repos = await apiRequest<GitHubRepo[]>(
    token,
    '/user/repos?per_page=100&sort=updated&affiliation=owner',
  );
  return repos ?? [];
}

export async function getRepository(
  token: string,
  owner: string,
  repo: string,
): Promise<GitHubRepo | null> {
  return apiRequest<GitHubRepo>(
    token,
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
    { allow404: true },
  );
}

export async function detectProfileRepository(
  token: string,
  login: string,
): Promise<GitHubRepo | null> {
  return getRepository(token, login, login);
}

export async function getFile(
  token: string,
  owner: string,
  repo: string,
  path: string,
  ref?: string,
): Promise<GitHubFile | null> {
  const query = ref ? `?ref=${encodeURIComponent(ref)}` : '';
  return apiRequest<GitHubFile>(
    token,
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodePath(path)}${query}`,
    { allow404: true },
  );
}

export function decodeFileContent(file: GitHubFile | null): string {
  if (!file?.content) return '';
  return Buffer.from(file.content, file.encoding === 'base64' ? 'base64' : 'utf8').toString('utf8');
}

export interface PutFileInput {
  message: string;
  content: string;
  sha?: string | null;
  branch?: string;
}

export async function putFile(
  token: string,
  owner: string,
  repo: string,
  path: string,
  input: PutFileInput,
): Promise<GitHubWriteResult> {
  const body: Record<string, string> = {
    message: input.message,
    content: Buffer.from(input.content, 'utf8').toString('base64'),
  };
  if (input.sha) body.sha = input.sha;
  if (input.branch) body.branch = input.branch;

  const result = await apiRequest<GitHubWriteResult>(
    token,
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodePath(path)}`,
    { method: 'PUT', body },
  );
  if (!result) {
    throw new GitHubApiError(502, 'GITHUB_ERROR', 'GitHub did not confirm the file write.');
  }
  return result;
}
