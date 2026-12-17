import { BRAND } from '@profileforge/shared';

/** Product identity shared by the shell, landing page and footer. */
export const SITE = {
  name: BRAND.name,
  tagline: 'Show the developer behind the code.',
  /** Source repository. Set in `BRAND` (packages/shared/src/brand.ts). */
  repoUrl: BRAND.url,
  /** Where visitors suggest ideas or report bugs. */
  issuesUrl: `${BRAND.url}/issues/new`,
  /** How to set up the project and open a pull request. */
  contributingUrl: `${BRAND.url}/blob/main/CONTRIBUTING.md`,
} as const;
