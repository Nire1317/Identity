# Architecture

Identity is a monorepo with two deployable apps and four shared packages. The frontend and API
communicate over a session-cookie-authenticated JSON API, and both render Markdown through the same
shared engine.

## System overview

```
                       ┌─────────────────────────────────────────────┐
                       │              Browser (identity-fe)          │
                       │  React 19 · Vite · Redux Toolkit · Tailwind │
                       │                                             │
                       │  builder state ──► preview (inline SVGs)    │
                       │        │                    ▲               │
                       │        │ autosave           │ marked +      │
                       │        ▼                    │ DOMPurify     │
                       └────────┼────────────────────┼───────────────┘
                                │ fetch /api         │
                                ▼                    │
                       ┌─────────────────────────────┴───────────────┐
                       │               API (identity-be)              │
                       │  Express · Zod · Sequelize · express-session │
                       │                                             │
                       │  routes ──► publish service ──► GitHub API  │
                       │     │             │                         │
                       │     │             └─ markdown-engine        │
                       │     ▼                                       │
                       │  Sequelize ──► PostgreSQL / SQLite          │
                       └─────────────────────────────────────────────┘
```

Packages:

| Package                           | Responsibility                                                             |
| --------------------------------- | -------------------------------------------------------------------------- |
| `@profileforge/shared`            | Types, Zod schemas, catalog metadata, API DTOs, asset naming, text helpers |
| `@profileforge/component-library` | Section definitions, defaults, field metadata, templates, project helpers  |
| `@profileforge/asset-generator`   | Deterministic SVG hero/typing/divider generation and asset collection      |
| `@profileforge/markdown-engine`   | Validated project config → Markdown, section rendering, README import      |

Both apps import these packages as TypeScript source. The API is bundled with esbuild
(`--packages=external` plus aliases to each package's `src/index.ts`), while Vite compiles them for
the browser. This keeps the source of truth in one place without a separate build step per package.

## Data model

The canonical entity is the project configuration:

```ts
interface ProjectConfig {
  title: string;
  theme: Theme; // preset, mode, accent, accentSecondary, background, surface, text, muted
  sections: Section[]; // ordered, each { id, type, visible, props }
}
```

Sections are discriminated unions validated by Zod in `packages/shared/src/types.ts`. The builder
never stores Markdown as its primary state — Markdown is a projection. The database also keeps a
`project_versions` row with the rendered Markdown so users can inspect or restore history, and an
`assets` table for generated SVGs that were published.

See [DATABASE.md](DATABASE.md) for tables and relationships.

## Markdown pipeline

```
ProjectConfig
   │  buildReadme(config, { assetMode, assetBaseUrl, username })
   ├─► collectProjectAssets(config, theme)        → [{ filename, content }]
   ├─► renderSectionMarkdown(section, ctx)        → per-section Markdown
   └─► join + normalize whitespace                → README.md
```

Asset modes:

| Mode       | Image URLs                                  | Used by                   |
| ---------- | ------------------------------------------- | ------------------------- |
| `relative` | `profileforge/hero-<id>.svg`                | Export / manual commit    |
| `url`      | `<assetBaseUrl>/profileforge/hero-<id>.svg` | GitHub publish            |
| `inline`   | `data:image/svg+xml;base64,…`               | Live preview (no network) |

The preview and publish paths both call `buildReadme`; the difference is only the asset mode and
base URL. This is what guarantees that what you see is what gets committed.

## Frontend

### Rendering and routing

`identity-fe` is a single-page app. The landing page and template gallery are public; `/dashboard`
and `/builder/:id` are wrapped in `RequireAuth`. The builder, dashboard and gallery are lazy-loaded
so the landing page does not ship dnd-kit or the engine.

### Builder state

`store/builderSlice.ts` owns the project. It keeps:

- `config` — the editable configuration (Immer-managed).
- `past` / `future` — bounded undo history (50 entries).
- `revision` / `savedRevision` — monotonically increasing counters; `selectIsDirty` compares them.
- `saveStatus`, `saveError`, `lastSavedAt`.
- `selectedSectionId` and the active property panel.

Edits go through a `commit(state, nextConfig, mergeKey)` helper that pushes the **previous** config
onto the undo stack. Consecutive edits to the same field within a 900 ms window share a merge key,
so typing a sentence is one undo step. Structural actions (add, remove, move, duplicate, visibility)
always create a new history entry.

Saving is deliberately independent of history: a save records the revision it captured
(`savingRevision`), and on success sets `savedRevision` to that value. Edits made while the request
is in flight stay dirty. Autosave debounces 1.2 s and skips while a save is pending; the toolbar
shows Saved / Saving / Unsaved / Not saved.

### Preview

`lib/preview.ts` memoizes `generatePreview(config, username)`, which calls the engine in `inline`
mode. Inline SVGs mean the preview works offline and never flashes broken images. `MarkdownView`
renders with `marked` (GFM) and sanitizes with DOMPurify, allowing `align`/`target`/`rel` and
`data:` image URIs but stripping scripts and event handlers.

### Design system

CSS variables (`--pf-bg`, `--pf-surface`, `--pf-elevated`, `--pf-line`, `--pf-text`, `--pf-muted`,
`--pf-accent`, `--pf-accent-2`) switch between dark and light chrome. The scheme is applied before
first paint by a small inline script in `index.html` (stored preference, otherwise system
preference). Project themes are separate and only affect generated assets and the README preview.

## API

The API is a conventional layered Express app:

- `app.ts` wires security headers, CORS, JSON body limits, session middleware, request logging,
  routers and the error handler.
- `middleware/auth.ts` loads the session user and exposes `requireAuth` / `requireGitHubUser`.
- `routes/*` mount middleware and rate limits; `controllers/*` validate input with Zod
  (`utils/validation.ts`) and delegate to `services/*` (GitHub, publishing, versions, migrator,
  seeder).
- `utils/errors.ts` + `utils/http.ts` + `middleware/error-handler.ts` map typed errors to a stable
  JSON envelope:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "…", "details": {} } }
```

GitHub rate limits (`403` with a rate-limit body) surface as HTTP `429 GITHUB_RATE_LIMITED`.

See [API.md](API.md) for endpoints.

## Authentication and sessions

- GitHub OAuth is a manual authorization-code flow (`/api/auth/github` → callback) with a `state`
  value stored in the session.
- GitHub always shows its account picker (`prompt=select_account`). The callback stores the profile
  and encrypted token in the session as a pending connection; nothing is linked until the user
  confirms the account on `/connect/github`. Confirming upserts the user, stores the encrypted
  access token and requested scopes, and rotates the session ID to prevent fixation. Cancelling
  revokes the new token.
- Sessions live in the `sessions` table through a Sequelize-backed store, so multiple API instances
  can share sessions and restarts do not sign everyone out.
- `GET /api/auth/session` is the frontend's bootstrap call. It reports whether GitHub OAuth is
  configured and whether demo auth is available, but never returns tokens.

## Publishing sequence

```
Client                     API                          GitHub
  │ POST publish/preview     │                              │
  ├─────────────────────────►│ build README (url mode)      │
  │                         ├─ GET contents/README.md ─────►│
  │◄─ markdown, assets,     │◄─ sha | 404 ─────────────────┤
  │   existing, warnings    │                              │
  │                         │                              │
  │ POST publish            │                              │
  │ { confirmOverwrite?,    │                              │
  │   commitMessage? }      │                              │
  ├─────────────────────────►│ re-render + re-check SHA     │
  │                         ├─ PUT assets (per file) ──────►│
  │                         ├─ PUT README.md ──────────────►│
  │◄─ commit, urls, project │◄─ commit sha ────────────────┤
```

Guarantees:

- Without `confirmOverwrite: true`, an existing README returns `409 CONFIRMATION_REQUIRED`.
- If the README SHA changed between preview and publish, the API returns `409 GITHUB_CONFLICT` and
  the client refreshes the preview.
- Assets are written before the README so the first render after publishing has working images.
- The target is always `<login>/<login>` on the repository's default branch, path `README.md`.
- Missing repositories return `GITHUB_REPO_NOT_FOUND` with a `createUrl`.
- Tokens with insufficient scopes return `GITHUB_FORBIDDEN`/`GITHUB_UNAUTHORIZED`.

## Deliberate deviations and trade-offs

- **SQLite by default.** The plan targeted PostgreSQL. Local development and tests use SQLite
  (`sqlite3`) to keep the clone-and-run path zero-setup; production is expected to set
  `DATABASE_URL` to PostgreSQL. Models select `JSONB` on PostgreSQL and `JSON` elsewhere.
- **A `sessions` table** was added beyond the six planned entities. Secure server-side sessions need
  shared storage; keeping them in the same database avoids a second infrastructure dependency.
- **Demo auth endpoint.** `POST /api/auth/dev` exists to verify the UI without GitHub credentials. It
  is compiled into the server but gated on `NODE_ENV !== 'production'`.
- **Token key fallback.** `TOKEN_ENCRYPTION_KEY` is optional and falls back to `SESSION_SECRET` to
  reduce configuration friction in development; production deployments should set it explicitly.
- **Shared packages ship TypeScript source.** This avoids a build pipeline per package at the cost of
  requiring consumers to bundle them (Vite, esbuild, tsx). It keeps type changes atomic.

## Known limitations

- Undo history is in memory; reloading a project starts a fresh history.
- Version history is recorded on explicit saves, not on every keystroke.
- The profile repository must already exist and be public (GitHub only renders profile READMEs from
  a public repository named after the user).
- Image rendering on GitHub can be cached for several minutes after publishing.
- GitHub OAuth credentials and PostgreSQL are required for full end-to-end publishing; the test
  suite uses an in-memory fake GitHub client instead.
