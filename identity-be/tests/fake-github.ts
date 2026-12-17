import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

interface FakeFile {
  content: string;
  sha: string;
}

interface FakeCall {
  method: string;
  url: string;
  body: Record<string, string> | undefined;
}

/** In-memory stand-in for the GitHub REST endpoints used by publishing. */
export class FakeGitHub {
  repositoryExists = true;
  isPrivate = false;
  canPush = true;
  rateLimited = false;
  readme: FakeFile | null = null;
  assets = new Map<string, FakeFile>();
  readmeShaSequence: string[] | null = null;
  calls: FakeCall[] = [];
  /** Account returned by the OAuth token exchange and `GET /user`. */
  oauthUser = {
    id: 4242,
    login: 'octo-dev',
    name: 'Octo Dev',
    email: null as string | null,
    avatar_url: 'https://avatars.example.com/octo-dev.png',
  };
  oauthToken = 'gho_fake_oauth_token_value';

  private readmeReads = 0;
  private counter = 1;

  install(): void {
    vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) =>
      this.handle(input, init),
    );
  }

  uninstall(): void {
    vi.unstubAllGlobals();
  }

  private json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
    return new Response(JSON.stringify(data), {
      status,
      headers: { 'content-type': 'application/json', ...headers },
    });
  }

  private async handle(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
    const url = new URL(String(input));
    const method = init?.method ?? 'GET';
    const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, string>) : undefined;
    this.calls.push({ method, url: `${url.pathname}${url.search}`, body });

    if (url.hostname === 'github.com' && url.pathname === '/login/oauth/access_token') {
      return this.json({
        access_token: this.oauthToken,
        scope: 'read:user,user:email,public_repo',
        token_type: 'bearer',
      });
    }
    if (url.pathname === '/user' && method === 'GET') return this.json(this.oauthUser);
    if (url.pathname.startsWith('/user/emails')) {
      return this.json([{ email: 'octo@example.com', primary: true, verified: true }]);
    }
    if (/^\/applications\/[^/]+\/token$/.test(url.pathname) && method === 'DELETE') {
      return new Response(null, { status: 204 });
    }

    if (url.pathname === '/user/repos') {
      if (this.rateLimited) {
        return this.json({ message: 'API rate limit exceeded for installation.' }, 403, {
          'x-ratelimit-remaining': '0',
        });
      }
      return this.json(
        this.repositoryExists
          ? [
              {
                name: 'demo-developer',
                full_name: 'demo-developer/demo-developer',
                private: this.isPrivate,
                default_branch: 'main',
                html_url: 'https://github.com/demo-developer/demo-developer',
                owner: { login: 'demo-developer' },
                permissions: { admin: true, push: this.canPush, pull: true },
              },
            ]
          : [],
      );
    }

    const repoMatch = /^\/repos\/([^/]+)\/([^/]+)$/.exec(url.pathname);
    if (repoMatch && method === 'GET') {
      if (this.rateLimited) {
        return this.json({ message: 'API rate limit exceeded for installation.' }, 403, {
          'x-ratelimit-remaining': '0',
        });
      }
      if (!this.repositoryExists) return this.json({ message: 'Not Found' }, 404);
      return this.json({
        name: repoMatch[2],
        full_name: `${repoMatch[1]}/${repoMatch[2]}`,
        private: this.isPrivate,
        default_branch: 'main',
        html_url: `https://github.com/${repoMatch[1]}/${repoMatch[2]}`,
        permissions: { admin: true, push: this.canPush, pull: true },
      });
    }

    const contentsMatch = /^\/repos\/([^/]+)\/([^/]+)\/contents\/(.+)$/.exec(url.pathname);
    if (contentsMatch) {
      const path = decodeURIComponent(contentsMatch[3] ?? '');

      if (method === 'GET') {
        if (path === 'README.md' && this.readme) {
          const sequence = this.readmeShaSequence;
          const sha = sequence
            ? (sequence[Math.min(this.readmeReads, sequence.length - 1)] ?? this.readme.sha)
            : this.readme.sha;
          this.readmeReads += 1;
          return this.json({
            type: 'file',
            sha,
            size: this.readme.content.length,
            content: Buffer.from(this.readme.content, 'utf8').toString('base64'),
            encoding: 'base64',
          });
        }
        const asset = this.assets.get(path);
        if (asset) {
          return this.json({
            type: 'file',
            sha: asset.sha,
            size: asset.content.length,
            content: Buffer.from(asset.content, 'utf8').toString('base64'),
            encoding: 'base64',
          });
        }
        return this.json({ message: 'Not Found' }, 404);
      }

      if (method === 'PUT' && body) {
        const current = path === 'README.md' ? this.readme : (this.assets.get(path) ?? null);
        if ((current && body.sha !== current.sha) || (!current && body.sha)) {
          return this.json({ message: 'sha does not match' }, 409);
        }
        const content = Buffer.from(body.content ?? '', 'base64').toString('utf8');
        const sha = `sha${this.counter++}`;
        if (path === 'README.md') this.readme = { content, sha };
        else this.assets.set(path, { content, sha });
        return this.json(
          {
            content: { sha, html_url: `https://github.com/owner/repo/blob/main/${path}` },
            commit: {
              sha: `commit${this.counter}`,
              html_url: `https://github.com/owner/repo/commit/${sha}`,
            },
          },
          201,
        );
      }
    }

    return this.json({ message: `unhandled ${method} ${url.pathname}` }, 500);
  }
}

describe('FakeGitHub harness', () => {
  const fake = new FakeGitHub();

  beforeEach(() => {
    fake.install();
  });

  afterEach(() => {
    fake.uninstall();
  });

  it('answers repository metadata like GitHub', async () => {
    const response = await fetch('https://api.github.com/repos/demo-developer/demo-developer');
    const body = (await response.json()) as { name: string };
    expect(response.status).toBe(200);
    expect(body.name).toBe('demo-developer');
  });
});
