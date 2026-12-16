# Identity

**Design your GitHub profile README visually. Keep the Markdown.**

Identity is an open-source, self-hostable builder for the `README.md` that GitHub shows on
your profile. Compose structured sections, generate SVG banners and dividers, preview the exact
Markdown that will be committed, then publish to your `username/username` repository — or download
the files and commit them yourself.

## Why another profile README tool?

Most generators are either a form that concatenates Markdown strings or a drag-and-drop canvas that
locks you into a proprietary format. Identity keeps a **structured project configuration as the
source of truth** and renders Markdown in exactly one place — the
[`@profileforge/markdown-engine`](packages/markdown-engine). That means:

- The preview, the export and the published file are produced by the same code.
- Every section stays editable; nothing is flattened into a screenshot.
- You can download `README.md`, the generated SVGs and a JSON copy of your project at any time.
- Publishing is a preview → confirm → write flow. An existing README is never replaced silently.

## Features

- **Nine composable sections** — Hero Banner, Introduction, About Me, Technology Stack, GitHub
  Statistics, Featured Projects, Social Links, Contact and Footer.
- **Nine official templates** — Minimal Developer, Professional Portfolio, Dark Developer, Modern
  Tech, Creative Developer, Open Source Maintainer, Early Career, Data & ML and Writer & DevRel.
  GitHub statistics use the signed-in user’s own account; nothing is hard-coded.
- **Real SVG assets** — gradient or animated-typing hero banners, badges and dividers generated
  from your project theme; inlined for live preview, written next to the README when publishing.
- **Live Markdown preview** rendered through the production engine and sanitized with DOMPurify.
- **Publish to GitHub** through the Contents API with SHA conflict detection, a confirmation step
  before overwriting, and assets committed before the README.
- **Server-side sessions and encrypted tokens** — GitHub access tokens are encrypted with
  AES-256-GCM and never reach the browser or `localStorage`.
- **Local-first development** — SQLite is the default database, so `npm install && npm run dev`
  works without Docker, PostgreSQL or GitHub credentials.
- **Undo/redo with coalesced history**, autosave, keyboard shortcuts, and a responsive builder with
  mobile panes.

## Tech stack

| Layer      | Choice                                                             |
| ---------- | ------------------------------------------------------------------ |
| Frontend   | React 19, Vite 6, TypeScript, Tailwind CSS, Redux Toolkit, dnd-kit |
| Backend    | Node.js 20+, Express 4, TypeScript, Sequelize, Zod                 |
| Database   | PostgreSQL in production, SQLite for local development and tests   |
| Rendering  | `marked` + DOMPurify on the client, shared Markdown engine on both |
| Publishing | GitHub OAuth App + GitHub Contents API                             |
| Testing    | Vitest, Supertest, Testing Library                                 |

## Repository layout

```
identity/
├─ identity-fe/                 React + Vite frontend
│  └─ src/
│     ├─ components/            UI primitives, layout, Markdown view
│     ├─ features/builder/      Outline, palette, property panel, preview
│     ├─ features/publish/      Export and publish dialogs
│     ├─ lib/                   API client, preview, theme, Markdown rendering
│     ├─ pages/                 Landing, dashboard, templates, builder, 404
│     └─ store/                 Redux slices (auth, builder, catalog, toasts)
├─ identity-be/                 Express + Sequelize API
│  ├─ src/
│  │  ├─ config/                Environment and database setup
│  │  ├─ controllers/           Request handlers
│  │  ├─ middleware/            Auth guard, error handler, request log
│  │  ├─ migrations/            Database schema migrations
│  │  ├─ models/                Sequelize models
│  │  ├─ routes/                auth, projects, templates, github, health
│  │  ├─ services/              GitHub client, publishing, seeding, versions
│  │  └─ utils/                 Crypto, sessions, validation, errors
│  └─ tests/                    API integration tests
├─ packages/
│  ├─ shared/                   Types, Zod schemas, catalog, API DTOs
│  ├─ component-library/        Section definitions, defaults, templates
│  ├─ markdown-engine/          Project config → Markdown
│  └─ asset-generator/          Theme → SVG banners and dividers
├─ templates/                   Notes on the official templates
├─ docs/                        Architecture, API, database, env, deployment
└─ package.json                 npm workspaces and root scripts
```

`identity-fe` and `identity-be` are intentionally separate deployments of one monorepo. The shared
packages under `packages/` are consumed by both.

## Quick start

Requirements: **Node.js 20.19+** (or 22.12+) and npm 10+. No database server is required for local
development.

```bash
git clone https://github.com/Nire1317/Identity.git
cd Identity
npm install
npm run dev
```

- Web: <http://localhost:5173>
- API: <http://localhost:4000> (`/api/health` for a health check)

On first start the API creates `identity-be/data/profileforge.sqlite`, runs migrations and seeds the
nine official templates and nine components.

### Signing in locally

Without GitHub OAuth credentials, development builds expose a **demo session** button. It calls
`POST /api/auth/dev` and creates a local user (`demo-developer`), which is enough to build, save,
export and explore the UI.

> Demo sign-in is hard-disabled when `NODE_ENV=production`; `DEV_AUTH_ENABLED` only takes effect in
> development.

### Enabling GitHub sign-in and publishing

1. Create a GitHub OAuth App at <https://github.com/settings/developers>.
2. Set the callback URL to `http://localhost:4000/api/auth/github/callback`.
3. Copy `identity-be/.env.example` to `identity-be/.env` and set `GITHUB_CLIENT_ID` and
   `GITHUB_CLIENT_SECRET`.
4. Restart the API and sign out/in.

GitHub sign-in requests the `read:user`, `user:email` and `public_repo` scopes. `public_repo` is
needed to write `README.md` and the generated SVGs to the public `username/username` repository. The
profile repository must exist before publishing; Identity links to GitHub's create page when it
does not.

See [docs/ENVIRONMENT.md](docs/ENVIRONMENT.md) for every variable.

## Scripts

| Command              | What it does                                       |
| -------------------- | -------------------------------------------------- |
| `npm run dev`        | API (tsx watch) + web (Vite) together              |
| `npm run dev:api`    | API only                                           |
| `npm run dev:web`    | Web only                                           |
| `npm run build`      | Production build of the API bundle and the web app |
| `npm run typecheck`  | `tsc --noEmit` across every workspace              |
| `npm test`           | Unit and integration tests across every workspace  |
| `npm run db:migrate` | Apply pending migrations                           |
| `npm run db:seed`    | Upsert official templates and components           |
| `npm run db:reset`   | Drop, re-migrate and re-seed (development only)    |
| `npm run format`     | Prettier write                                     |

Run a single workspace with npm's `-w` flag, for example:

```bash
npm test -w @profileforge/api
npm run typecheck -w @profileforge/web
```

## How it works

1. The builder edits a `ProjectConfig` — `{ title, theme, sections[] }` — in Redux. Every section is
   a typed object with `id`, `type`, `props` and `visible`.
2. `@profileforge/markdown-engine` validates the config with Zod, renders each visible section and
   joins them with a single asset map. It supports three asset modes:
   - `relative` (export): `profileforge/hero-<id>.svg`
   - `url` (publish): absolute `raw.githubusercontent.com` URLs
   - `inline` (live preview): `data:image/svg+xml` URIs
3. `POST /api/github/publish/preview` renders the same Markdown server-side, fetches the current
   README SHA, and returns exactly what would be written.
4. `POST /api/github/publish` re-checks the SHA, commits assets first, then `README.md`. A changed
   SHA returns `GITHUB_CONFLICT`; an existing README returns `CONFIRMATION_REQUIRED` until the
   client sends `confirmOverwrite: true`.

More detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Security model

- Sessions are stored server-side in the `sessions` table; the browser only holds an HttpOnly
  cookie (`pf.sid`, `SameSite=Lax` by default, `Secure` in production).
- GitHub tokens are encrypted at rest with AES-256-GCM using `TOKEN_ENCRYPTION_KEY` (falling back to
  `SESSION_SECRET`). They are never serialized into an API response.
- Publishing requires an authenticated session and a connected GitHub account.
- Existing READMEs are protected by an explicit confirmation flag and an optimistic-concurrency SHA
  check that happens immediately before the write.
- Markdown is sanitized before rendering; generated SVGs escape user text.
- The API refuses to start in production without a 32+ character `SESSION_SECRET`.

See [SECURITY.md](SECURITY.md) for reporting vulnerabilities.

## Templates

The nine official templates live in
[`packages/component-library/src/templates.ts`](packages/component-library/src/templates.ts). They
are seeded into the database so API clients can list them, and the frontend falls back to the
bundled copies if the API is unavailable. See [templates/README.md](templates/README.md).

## Deployment

The frontend and API deploy independently. A Render blueprint, a Vercel SPA config and a Neon
walkthrough are included:

- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)
- [`render.yaml`](render.yaml)
- [`identity-fe/vercel.json`](identity-fe/vercel.json)

Never deploy with `DEV_AUTH_ENABLED=true` or a default `SESSION_SECRET`.

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) and
[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) first. Good first issues include new section types,
additional templates and accessibility improvements in the builder.

## License

[MIT](LICENSE) © Identity contributors.

Identity is not affiliated with GitHub. "GitHub" is a trademark of GitHub, Inc.
