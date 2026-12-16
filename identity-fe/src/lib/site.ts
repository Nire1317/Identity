import { BRAND } from '@profileforge/shared';

/** Product identity shared by the shell, landing page and footer. */
export const SITE = {
  name: BRAND.name,
  tagline: 'Show the developer behind the code.',
  /** Source repository. Set in `BRAND` (packages/shared/src/brand.ts). */
  repoUrl: BRAND.url,
} as const;
