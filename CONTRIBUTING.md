# Contributing to Identity

Thanks for taking the time to contribute. This document covers local setup, the shape of the
codebase, and what a good pull request looks like.

## Code of conduct

By participating you agree to the [Code of Conduct](CODE_OF_CONDUCT.md). Please report unacceptable
behaviour to the maintainers listed in [SECURITY.md](SECURITY.md#contact).

## Getting started

```bash
git clone https://github.com/Nire1317/Identity.git
cd Identity
npm install
npm run dev
```

Requirements: Node.js 20.19+ (or 22.12+) and npm 10+. Local development uses SQLite by default, so
you do not need PostgreSQL, Docker or GitHub OAuth credentials to work on most of the app.

- Web: <http://localhost:5173>
- API: <http://localhost:4000>
- Demo sign-in: click **Start building** with no GitHub credentials configured.

Before opening a pull request:

```bash
npm run typecheck
npm test
npm run build
npm run format:check
```

## Where things live

| Area                      | Path                             |
| ------------------------- | -------------------------------- |
| React app                 | `identity-fe/src`                |
| Express API               | `identity-be/src`                |
| API integration tests     | `identity-be/tests`              |
| Shared types and schemas  | `packages/shared/src`            |
| Sections and templates    | `packages/component-library/src` |
| Markdown generation       | `packages/markdown-engine/src`   |
| SVG generation            | `packages/asset-generator/src`   |
| Architecture and API docs | `docs/`                          |

The most important rule: **Markdown is generated only in `packages/markdown-engine`.** If a change
needs a different Markdown output, change the section renderer or the engine. Do not concatenate
section strings in the API or frontend.

### Adding a section type

1. Add the props type and Zod schema in `packages/shared/src/types.ts`.
2. Add the section definition (fields, defaults, Markdown renderer) in
   `packages/component-library/src/registry.ts` and export it from the package index.
3. If the section needs an asset, add the builder in `packages/asset-generator/src` and extend
   `collectProjectAssets`.
4. Add the component metadata to `packages/component-library/src/components.ts` so seeding picks it
   up.
5. Add tests in the component library and markdown engine. Run `npm run db:seed` to upsert.
6. Confirm the property panel renders the new fields. New field types need support in
   `identity-fe/src/features/builder/fields/FieldEditor.tsx`.

### Adding a template

Add a template to `packages/component-library/src/templates.ts` using `createProjectConfig`, then
run `npm run db:seed`. Templates must be valid against the shared schema (`buildReadme` throws
otherwise) and should be visually distinct without relying on external images.

## Coding conventions

- TypeScript strict mode is on; avoid `any` and non-null assertions where a guard is clearer.
- Keep shared contracts in `packages/shared`; do not duplicate DTO shapes between apps.
- The API uses extensionless internal imports and is bundled with esbuild.
- Prefer small, focused components. The builder's state belongs in Redux, not component state,
  unless it is purely local UI (open/closed, active tab).
- Keep user-facing copy in plain language and sentence case.
- Do not introduce paid services or telemetry.

## Commit and pull request guidelines

- Keep commits focused. Conventional prefixes (`feat:`, `fix:`, `docs:`, `test:`, `chore:`) are
  appreciated but not enforced.
- Describe the user-visible change and how you verified it. Include screenshots for UI changes.
- Link the issue the PR closes (`Closes #123`).
- Add or update tests for behaviour changes. A bug fix should include a regression test.
- Do not commit secrets, `.env` files, database files or build output.
- Do not bump dependency versions unrelated to the change.

## Reporting bugs

Use the GitHub issue templates. Include:

- Steps to reproduce, expected and actual behaviour.
- Browser/Node versions.
- Whether you used SQLite or PostgreSQL and whether GitHub OAuth was configured.
- Relevant API logs (redact tokens, cookies and personal data).

Security issues must not be filed publicly — see [SECURITY.md](SECURITY.md).

## License

By contributing you agree that your contributions are licensed under the [MIT License](LICENSE).
