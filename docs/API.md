# API reference

Base URL in development: `http://localhost:4000/api`. The frontend uses `/api` through the Vite
dev proxy (or `VITE_API_URL` when deployed separately).

All requests and responses are JSON (`Content-Type: application/json`), except OAuth redirects and
`204 No Content` responses. Authentication uses an HttpOnly session cookie; the client must send
credentials (`fetch(..., { credentials: 'include' })`).

## Conventions

### Success bodies

Single resources are wrapped in a named key:

```json
{ "project": { "id": "…", "title": "…" } }
```

Collections use the plural key:

```json
{ "projects": [ … ] }
```

### Error envelope

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable message.",
    "details": {
      "issues": [{ "path": "title", "message": "String must contain at most 120 character(s)" }]
    }
  }
}
```

| Status  | Typical codes                                                                  |
| ------- | ------------------------------------------------------------------------------ |
| 400     | `GITHUB_NOT_CONNECTED`, malformed JSON                                         |
| 401     | `UNAUTHENTICATED`                                                              |
| 403     | `FORBIDDEN`, `GITHUB_FORBIDDEN`                                                |
| 404     | `NOT_FOUND`, `GITHUB_NOT_FOUND`                                                |
| 409     | `CONFLICT`, `CONFIRMATION_REQUIRED`, `GITHUB_CONFLICT`, `PROFILE_REPO_MISSING` |
| 422     | `VALIDATION_ERROR`                                                             |
| 429     | `RATE_LIMITED`, `GITHUB_RATE_LIMITED`                                          |
| 500     | `INTERNAL_ERROR`                                                               |
| 502/503 | `GITHUB_ERROR`, `GITHUB_OAUTH_FAILED`, `GITHUB_NOT_CONFIGURED`                 |

Request-shape validation errors list each Zod issue under `details.issues` as `{ path, message }`
(`path` is dot-joined, or `(root)`). Project-config validation failures (`config` that does not
match the shared schema) return `422 VALIDATION_ERROR` with the reason in `message` and no
`details`.

### Rate limits

- `GET /api/auth/github` and `/api/auth/github/callback`: 60 requests / 15 min / IP (shared).
- `POST /api/github/publish` and `/api/github/publish/preview`: 30 requests / 15 min / IP (shared).

Rate limits are skipped in the test environment.

Both use standard `RateLimit-*` headers.

## Health

### `GET /api/health`

No authentication. Verifies the database connection.

```json
{
  "status": "ok",
  "database": "up",
  "version": "0.1.0",
  "uptimeSeconds": 42,
  "timestamp": "2026-01-01T00:00:00.000Z"
}
```

Returns `503` with `"database": "down"` when the connection check fails.

## Authentication

### `GET /api/auth/session`

Returns the current session without ever exposing tokens.

```json
{
  "authenticated": true,
  "user": {
    "id": "uuid",
    "login": "octocat",
    "name": "The Octocat",
    "avatarUrl": "https://avatars.githubusercontent.com/u/1?v=4",
    "email": null,
    "connected": true,
    "connectedAt": "2026-01-01T00:00:00.000Z",
    "tokenScopes": ["read:user", "public_repo"]
  },
  "githubOAuthConfigured": true,
  "devAuthEnabled": false
}
```

`user` is `null` when unauthenticated. `connected` reflects whether a GitHub token is stored.

### `GET /api/auth/github`

Starts the OAuth flow (302 to GitHub with `prompt=select_account`, so GitHub always shows its
account picker). Responds `503 GITHUB_NOT_CONFIGURED` when `GITHUB_CLIENT_ID`/`GITHUB_CLIENT_SECRET`
are missing.

### `GET /api/auth/github/callback`

OAuth callback. On success it links **nothing yet**: it keeps the GitHub profile and the encrypted
token in the session as a pending connection for 10 minutes and redirects to
`{WEB_ORIGIN}/connect/github`, where the user confirms or cancels. On failure it redirects to
`{WEB_ORIGIN}/?authError=<message>`.

### `GET /api/auth/github/pending`

Returns `{ pending: PendingGitHubConnectionDTO }` (login, name, email, avatar, scopes, `expiresAt`
and `currentLogin` when someone is already signed in). Never includes the token. `404 NOT_FOUND`
when nothing is pending or it expired.

### `POST /api/auth/github/confirm`

Body must be `{ "confirm": true }` (`422 VALIDATION_ERROR` otherwise). The JSON body forces a CORS
preflight, so other sites cannot confirm on the user's behalf. Upserts the user, stores the encrypted
token, regenerates the session and returns a `SessionDTO`. `404 NOT_FOUND` when nothing is pending.

### `POST /api/auth/github/cancel`

Discards the pending connection and revokes its new token on GitHub (best effort). Returns
`{ "ok": true }`.

### `POST /api/auth/logout`

Destroys the session and clears the cookie. Returns `{ "ok": true }`.

### `DELETE /api/auth/github`

Requires authentication. Removes the stored GitHub token and scopes but keeps the account and
projects. Returns the updated public user.

### `POST /api/auth/dev`

Development only. Creates or reuses the local `demo-developer` account, signs in and returns the
same shape as `GET /api/auth/session`.

```json
{
  "authenticated": true,
  "user": { "login": "demo-developer", "connected": false, … },
  "githubOAuthConfigured": false,
  "devAuthEnabled": true
}
```

Returns `404` when `DEV_AUTH_ENABLED` is false or `NODE_ENV=production`.

## Projects

All project endpoints require authentication and operate only on the caller's projects. Another
user's project ID returns `404` (not `403`) to avoid leaking existence.

### `GET /api/projects`

Lists up to 100 projects, newest first.

```json
{
  "projects": [
    {
      "id": "uuid",
      "title": "My profile",
      "publishStatus": "draft",
      "publishedAt": null,
      "publishedRepo": null,
      "publishedPath": null,
      "publishedUrl": null,
      "templateSlug": "minimal-developer",
      "sectionCount": 8,
      "createdAt": "…",
      "updatedAt": "…"
    }
  ]
}
```

### `POST /api/projects`

```json
{
  "title": "Optional override",
  "templateSlug": "minimal-developer",
  "config": { "title": "…", "theme": { … }, "sections": [ … ] }
}
```

- `config` takes precedence over `templateSlug`.
- Without either, a default eight-section project is created.
- `title` (max 120 chars) overrides the config title.
- Returns `201 { project }` with the full `config`.

### `GET /api/projects/:id`

Returns `{ project }` including the full config.

### `PATCH /api/projects/:id`

```json
{
  "title": "New title",
  "config": { … },
  "snapshot": true
}
```

`config` is validated and normalized. `snapshot: true` also records a `project_versions` row and
returns `{ project, version }` where `version` is `{ id, version, createdAt }`. The builder sends
`snapshot` only on explicit save / publish, not on autosave.

### `DELETE /api/projects/:id`

Deletes the project and its versions and assets. Returns `204`.

### `POST /api/projects/:id/duplicate`

Copies the project with fresh section IDs and a `" copy"` title suffix. Returns `201 { project }`.

### `GET /api/projects/:id/versions`

Returns up to 20 version summaries, newest first.

```json
{ "versions": [{ "id": "uuid", "version": 4, "createdAt": "…" }] }
```

### `POST /api/projects/:id/versions`

Creates a snapshot of the current project immediately. Returns `201 { version }`.

### `POST /api/projects/:id/versions/:versionId/restore`

Copies the stored config back onto the project and marks it `draft`. The current state is not
automatically snapshotted first — the builder asks before restoring. Returns `{ project }`.

## Templates

Public (no authentication).

### `GET /api/templates`

```json
{ "templates": [ { "id": "…", "slug": "minimal-developer", "name": "Minimal Developer", "sections": ["hero", "about", …], "config": { … }, … } ] }
```

### `GET /api/templates/:slug`

Returns `{ template }` or `404`.

## GitHub

All GitHub endpoints require an authenticated session **and** a stored GitHub token
(`GITHUB_NOT_CONNECTED`, HTTP 400, otherwise).

### `GET /api/github/repos`

Lists repositories the token can see, marking the profile repository.

```json
{
  "repos": [
    {
      "name": "octocat",
      "fullName": "octocat/octocat",
      "private": false,
      "defaultBranch": "main",
      "url": "https://github.com/octocat/octocat",
      "isProfileRepo": true
    }
  ]
}
```

### `GET /api/github/profile-repo`

Detects `<login>/<login>`.

```json
{
  "login": "octocat",
  "repo": {
    "name": "octocat",
    "fullName": "octocat/octocat",
    "private": false,
    "defaultBranch": "main",
    "url": "…"
  },
  "expectedName": "octocat"
}
```

`repo` is `null` when it does not exist.

### `POST /api/github/publish/preview`

```json
{ "projectId": "uuid" }
```

Renders the README and inspects the target repository without writing anything.

```json
{
  "preview": {
    "markdown": "…",
    "assets": [{ "filename": "profileforge/hero-…svg", "content": "<svg …>" }],
    "target": { "owner": "octocat", "repo": "octocat", "branch": "main", "path": "README.md" },
    "existing": { "exists": true, "sha": "abc123", "size": 4210 },
    "existingPreview": "<p align=\"center\">…",
    "warnings": ["…"],
    "assetsBaseUrl": "https://raw.githubusercontent.com/octocat/octocat/main"
  }
}
```

Errors: `409 PROFILE_REPO_MISSING` (includes `details.createUrl`), `403 GITHUB_FORBIDDEN`,
`422 VALIDATION_ERROR` if the config cannot render.

### `POST /api/github/publish`

```json
{
  "projectId": "uuid",
  "confirmOverwrite": true,
  "commitMessage": "docs: update profile README"
}
```

- `confirmOverwrite` is required when README.md already exists; otherwise
  `409 CONFIRMATION_REQUIRED`.
- The API re-checks the README SHA immediately before writing. If it changed since the preview it
  returns `409 GITHUB_CONFLICT` and writes nothing.
- Assets are committed first, then `README.md`. Each file uses the GitHub Contents API with the
  current SHA, so repeated publishes update rather than duplicate.
- `commitMessage` is optional (max 180 chars) and sanitized; a default is used otherwise.
- Returns `{ result }` with the updated project, commit SHA/URL, target and profile URL.

```json
{
  "result": {
    "project": { "id": "…", "publishStatus": "published", … },
    "commitSha": "…",
    "commitUrl": "https://github.com/octocat/octocat/commit/…",
    "target": { "owner": "octocat", "repo": "octocat", "branch": "main", "path": "README.md" },
    "publishedUrl": "https://github.com/octocat/octocat",
    "updated": true
  }
}
```

## CORS and cookies

- `WEB_ORIGIN` is the only allowed CORS origin; credentials are allowed.
- Cookie: `pf.sid` (configurable), `HttpOnly`, `SameSite=Lax` locally / configurable in production,
  `Secure` in production.
- Mutating endpoints rely on the session cookie and the JSON `Content-Type`. Cross-site form posts
  cannot send that content type without a CORS preflight, which `WEB_ORIGIN` blocks.

## Examples

```bash
# Session
curl -s http://localhost:4000/api/auth/session | jq

# Demo sign-in and reuse the cookie
curl -s -c cookies.txt -X POST http://localhost:4000/api/auth/dev | jq
curl -s -b cookies.txt http://localhost:4000/api/projects | jq

# Create a project from a template
curl -s -b cookies.txt -X POST http://localhost:4000/api/projects \
  -H 'Content-Type: application/json' \
  -d '{"templateSlug":"minimal-developer"}' | jq

# Preview a publish (requires a connected GitHub account)
curl -s -b cookies.txt -X POST http://localhost:4000/api/github/publish/preview \
  -H 'Content-Type: application/json' \
  -d '{"projectId":"<uuid>"}' | jq
```
