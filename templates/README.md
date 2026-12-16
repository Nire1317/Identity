# Templates

The nine official templates are code, not static files. They live in
[`packages/component-library/src/templates.ts`](../packages/component-library/src/templates.ts) and
are seeded into the `templates` table by `identity-be/src/services/seeder.ts`.

Keeping them as typed `ProjectConfig` objects means:

- They are validated by the same Zod schema as user projects.
- The gallery, the preview and the publish path all render them through the same engine.
- A template can be updated without migrating the database; re-run `npm run db:seed`.

| Slug                     | Name                   | Category     | Character                                            |
| ------------------------ | ---------------------- | ------------ | ---------------------------------------------------- |
| `minimal-developer`      | Minimal Developer      | Minimal      | Text-first, quiet, no hero image                     |
| `professional-portfolio` | Professional Portfolio | Portfolio    | Gradient hero, featured work table, contact          |
| `dark-developer`         | Dark Developer         | Dark         | Animated typing banner, stacked stats, compact links |
| `modern-tech`            | Modern Tech            | Modern       | Product-style gradient hero, project cards, metrics  |
| `creative-developer`     | Creative Developer     | Creative     | Expressive colours, warm intro, project grid         |
| `open-source-maintainer` | Open Source Maintainer | Open Source  | Maintained projects, activity, sponsorship call      |
| `early-career`           | Early Career           | Early Career | Typing banner, learning goals, streak stats          |
| `data-ml-engineer`       | Data & ML              | Data         | Dark amber theme, models and pipelines, stats        |
| `writer-devrel`          | Writer & DevRel        | Writing      | Serif type, articles and talks, speaking contact     |

## Using a template

- In the app: **Templates → Use template** creates a project and opens the builder.
- Via the API: `POST /api/projects` with `{ "templateSlug": "minimal-developer" }`.
- Programmatically: `configFromTemplate(slug, title?)` from `@profileforge/component-library`.

Templates are starting points. Every section can be reordered, hidden, duplicated or edited after
creation; nothing is locked.

## Adding a template

1. Add the template to `packages/component-library/src/templates.ts` using `createProjectConfig`
   and explicit section props.
2. Make sure it is visually distinct and includes `hero`, `about` and at least one call to action.
3. Leave statistics usernames empty so they use the signed-in user’s own GitHub account.
4. Run `npm run db:seed -w @profileforge/api`.
5. Add a rendering test if the template relies on unusual props.
