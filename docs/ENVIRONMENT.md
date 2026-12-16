# Environment variables

The API reads configuration once at startup from `identity-be/.env` (or the process environment).
Copy the template and edit it:

```bash
cp identity-be/.env.example identity-be/.env
```

The frontend reads Vite variables at **build time** from `identity-fe/.env` or the build
environment.

## API (`identity-be`)

### Core

| Variable         | Default                  | Description                                                                                            |
| ---------------- | ------------------------ | ------------------------------------------------------------------------------------------------------ |
| `NODE_ENV`       | `development`            | `development`, `test` or `production`. Production enables hard security checks and disables demo auth. |
| `PORT`           | `4000`                   | HTTP port.                                                                                             |
| `WEB_ORIGIN`     | `http://localhost:5173`  | Frontend origin. Used for CORS and post-OAuth redirects. No trailing slash.                            |
| `API_PUBLIC_URL` | `http://localhost:$PORT` | Public base URL of the API. Used to build the OAuth callback URL.                                      |
| `LOG_LEVEL`      | `debug` / `info`         | `debug`, `info`, `warn`, `error`.                                                                      |

### Database

| Variable                  | Default                      | Description                                                                                          |
| ------------------------- | ---------------------------- | ---------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`            | _(empty)_                    | PostgreSQL connection string. When set, PostgreSQL is used. When empty, SQLite is used.              |
| `SQLITE_STORAGE`          | `./data/profileforge.sqlite` | SQLite file path, relative to `identity-be`.                                                         |
| `DB_SSL`                  | auto                         | Force (`true`) or disable (`false`) SSL for PostgreSQL. Defaults to on unless the host is localhost. |
| `RUN_MIGRATIONS_ON_START` | `true`                       | Apply pending migrations when the server boots.                                                      |
| `RUN_SEED_ON_START`       | `true`                       | Upsert official templates/components when the server boots.                                          |

PostgreSQL example:

```
DATABASE_URL=postgres://user:password@ep-xxx.eu-central-1.aws.neon.tech/profileforge?sslmode=require
```

### Security and sessions

| Variable                  | Default                       | Description                                                                                                                          |
| ------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `SESSION_SECRET`          | dev-only constant             | **Required** in production, minimum 32 characters. Signs the session cookie.                                                         |
| `TOKEN_ENCRYPTION_KEY`    | falls back to the session key | AES-256-GCM key for GitHub tokens. Set a separate value in production. Rotating it invalidates stored tokens (users must reconnect). |
| `SESSION_COOKIE_NAME`     | `pf.sid`                      | Cookie name.                                                                                                                         |
| `SESSION_COOKIE_SECURE`   | `true` in production          | Send the cookie only over HTTPS. Keep `true` in production.                                                                          |
| `SESSION_COOKIE_SAMESITE` | `lax`                         | `lax`, `strict` or `none`. Use `none` only when the API and web app are on different sites, and only together with `Secure`.         |
| `TRUST_PROXY`             | `true` in production          | Trust `X-Forwarded-*` headers. Enable behind Render, Fly, nginx, etc.                                                                |

Generate secrets with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

### GitHub OAuth App

| Variable               | Default                                      | Description                                               |
| ---------------------- | -------------------------------------------- | --------------------------------------------------------- |
| `GITHUB_CLIENT_ID`     | _(empty)_                                    | OAuth App client ID.                                      |
| `GITHUB_CLIENT_SECRET` | _(empty)_                                    | OAuth App client secret.                                  |
| `GITHUB_CALLBACK_URL`  | `${API_PUBLIC_URL}/api/auth/github/callback` | Must match the callback URL configured on GitHub exactly. |

Create the app at <https://github.com/settings/developers>. Identity requests the scopes
`read:user`, `user:email` and `public_repo`:

- `read:user` / `user:email` — identity and email.
- `public_repo` — write `README.md` and SVG assets to the public `username/username` repository.

Without OAuth credentials the API still runs; publishing is disabled and the UI explains why.

### Development

| Variable           | Default                                    | Description                                                                      |
| ------------------ | ------------------------------------------ | -------------------------------------------------------------------------------- |
| `DEV_AUTH_ENABLED` | `true` in development, false in production | Enables `POST /api/auth/dev` (demo session). Ignored when `NODE_ENV=production`. |

## Frontend (`identity-fe`)

| Variable       | Default | Description                                                                                                                                     |
| -------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `VITE_API_URL` | `/api`  | Base URL of the API, including `/api`. Use an absolute URL when the API is on another origin, e.g. `https://profileforge-api.onrender.com/api`. |

In development the Vite proxy forwards `/api` to `http://localhost:4000`, so no variable is needed.
Vite inlines this value at build time; rebuild after changing it.

## Validation and failure behaviour

- `NODE_ENV=production` without `SESSION_SECRET`, or with a secret shorter than 32 characters,
  aborts startup with a clear error.
- `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` must both be present for OAuth to count as
  configured; a partial pair is treated as unconfigured.
- `DATABASE_URL` always selects PostgreSQL. A malformed URL fails on the first query.
- Invalid boolean values fall back to the default; booleans accept `1/true/yes/on`.

## Production checklist

- [ ] `NODE_ENV=production`
- [ ] `SESSION_SECRET` generated, 32+ characters, stored in the platform's secret manager
- [ ] `TOKEN_ENCRYPTION_KEY` generated and stored separately
- [ ] `DATABASE_URL` points at PostgreSQL with backups enabled
- [ ] `WEB_ORIGIN` is the exact HTTPS frontend origin
- [ ] `API_PUBLIC_URL` is the exact public HTTPS API URL
- [ ] GitHub OAuth callback URL matches `GITHUB_CALLBACK_URL`
- [ ] `DEV_AUTH_ENABLED` is absent or `false`
- [ ] TLS terminates in front of the API and `TRUST_PROXY=true`
