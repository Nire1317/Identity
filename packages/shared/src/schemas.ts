import { z } from 'zod';
import {
  MAX_SECTIONS,
  MAX_TEXT_LENGTH,
  MAX_TITLE_LENGTH,
  MAX_URL_LENGTH,
  PROJECT_SCHEMA_VERSION,
  SECTION_TYPES,
  type ProjectConfig,
  type Section,
  type SectionPropsMap,
  type SectionType,
} from './types';

/** Colors are embedded into SVG, so only plain hex values are accepted. */
const hexColor = z
  .string()
  .regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, 'Use a hex color like #6366F1');

const text = (max = MAX_TEXT_LENGTH) => z.string().max(max);
const url = z.string().max(MAX_URL_LENGTH);

export const themeSchema = z.object({
  mode: z.enum(['dark', 'light']).default('dark'),
  accent: hexColor.default('#6366F1'),
  accentSecondary: hexColor.default('#22D3EE'),
  background: hexColor.default('#0B1120'),
  surface: hexColor.default('#111827'),
  text: hexColor.default('#E5E7EB'),
  muted: hexColor.default('#94A3B8'),
  font: z.enum(['sans', 'serif', 'mono']).default('sans'),
});

const alignment = z.enum(['left', 'center']).default('center');

export const heroPropsSchema = z.object({
  headline: text(120).default('Hi, I am a developer'),
  subtitle: text(240).default('I build thoughtful tools for the web.'),
  tagline: text(200).default('Always shipping. Always learning.'),
  alignment,
  bannerStyle: z.enum(['gradient', 'typing', 'none']).default('gradient'),
  typingLines: z
    .array(text(80))
    .max(10)
    .default(['Full-stack developer', 'Open source contributor', 'Systems thinker']),
});

export const introPropsSchema = z.object({
  heading: text(120).default('Introduction'),
  text: text(3000).default(
    'I am a software engineer focused on building reliable products. This README is my developer identity: what I work on, what I care about, and how to reach me.',
  ),
  alignment,
  imageUrl: url.default(''),
  imageAlt: text(160).default('Workspace illustration'),
  imageWidth: z.number().int().min(120).max(600).default(260),
});

export const aboutPropsSchema = z.object({
  heading: text(120).default('About Me'),
  bio: text(3000).default(
    'I enjoy solving problems that mix product thinking with engineering depth. Currently exploring developer tooling, distributed systems, and design systems.',
  ),
  highlights: z
    .array(text(200))
    .max(10)
    .default([
      'Building developer tools and open-source projects',
      'Interested in TypeScript, Go, and PostgreSQL',
      'Writing about engineering and product decisions',
    ]),
  layout: z.enum(['paragraph', 'bullets', 'both']).default('both'),
  alignment,
});

export const techGroupSchema = z.object({
  label: text(80).default('Core'),
  items: z.array(text(60)).max(30).default(['TypeScript', 'React', 'Node.js']),
});

export const techStackPropsSchema = z.object({
  heading: text(120).default('🛠️ Technology Stack'),
  style: z.enum(['logos', 'icons', 'badges', 'flat', 'list']).default('logos'),
  groups: z
    .array(techGroupSchema)
    .max(6)
    .default([
      {
        label: 'Frontend',
        items: ['TypeScript', 'React', 'Tailwind CSS'],
      },
      {
        label: 'Backend',
        items: ['Node.js', 'Express', 'PostgreSQL'],
      },
      {
        label: 'Tooling',
        items: ['Vite', 'Docker', 'GitHub Actions'],
      },
    ]),
});

export const githubStatsPropsSchema = z.object({
  heading: text(120).default('GitHub Statistics'),
  // Empty means "the signed-in user's GitHub login", so nobody publishes someone else's stats.
  username: text(80).default(''),
  cards: z
    .array(z.enum(['stats', 'languages', 'streak', 'trophies', 'activity']))
    .max(5)
    .default(['stats', 'languages', 'streak']),
  theme: z.enum(['dark', 'light', 'radical', 'tokyonight', 'gruvbox']).default('tokyonight'),
  hideBorder: z.boolean().default(true),
  layout: z.enum(['row', 'column']).default('row'),
});

export const projectItemSchema = z.object({
  name: text(80).default('new-project'),
  description: text(240).default('One line on what it does and who it helps.'),
  url: url.default('https://github.com/octocat/new-project'),
  language: text(40).default('TypeScript'),
  stars: z.number().int().min(0).max(2_000_000).default(0),
});

export const featuredProjectsPropsSchema = z.object({
  heading: text(120).default('Featured Projects'),
  layout: z.enum(['list', 'table', 'cards']).default('list'),
  projects: z
    .array(projectItemSchema)
    .max(9)
    .default([
      {
        name: 'your-best-project',
        description: 'One line on what it does and who it helps.',
        url: 'https://github.com/octocat/your-best-project',
        language: 'TypeScript',
        stars: 0,
      },
      {
        name: 'dotfiles',
        description: 'My terminal, editor, and shell configuration.',
        url: 'https://github.com/octocat/dotfiles',
        language: 'Shell',
        stars: 0,
      },
    ]),
});

export const socialLinkSchema = z.object({
  platform: text(40).default('github'),
  url: url.default('https://github.com/octocat'),
  label: text(60).default(''),
});

export const socialLinksPropsSchema = z.object({
  heading: text(120).default('Connect'),
  style: z.enum(['badges', 'compact', 'list']).default('badges'),
  links: z
    .array(socialLinkSchema)
    .max(12)
    .default([
      { platform: 'github', url: 'https://github.com/octocat', label: '' },
      { platform: 'linkedin', url: 'https://linkedin.com/in/octocat', label: '' },
      { platform: 'x', url: 'https://x.com/octocat', label: '' },
    ]),
});

export const contactPropsSchema = z.object({
  heading: text(120).default('Get in Touch'),
  message: text(600).default(
    'Have a project in mind, a question, or just want to say hello? My inbox is always open.',
  ),
  email: z.string().max(254).default('hello@example.com'),
  calendarUrl: url.default(''),
  alignment,
});

export const footerPropsSchema = z.object({
  text: text(200).default('Thanks for visiting my profile.'),
  alignment,
  showYear: z.boolean().default(true),
  showAttribution: z.boolean().default(true),
});

export const sectionPropsSchemas = {
  hero: heroPropsSchema,
  intro: introPropsSchema,
  about: aboutPropsSchema,
  techStack: techStackPropsSchema,
  githubStats: githubStatsPropsSchema,
  featuredProjects: featuredProjectsPropsSchema,
  socialLinks: socialLinksPropsSchema,
  contact: contactPropsSchema,
  footer: footerPropsSchema,
} satisfies Record<SectionType, z.ZodTypeAny>;

const sectionBase = {
  id: z
    .string()
    .min(1)
    .max(64)
    .regex(/^[a-zA-Z0-9_-]+$/, 'Section ids may only contain letters, numbers, - and _'),
  visible: z.boolean().default(true),
};

export const sectionSchema = z.discriminatedUnion('type', [
  z.object({ ...sectionBase, type: z.literal('hero'), props: heroPropsSchema }),
  z.object({ ...sectionBase, type: z.literal('intro'), props: introPropsSchema }),
  z.object({ ...sectionBase, type: z.literal('about'), props: aboutPropsSchema }),
  z.object({ ...sectionBase, type: z.literal('techStack'), props: techStackPropsSchema }),
  z.object({ ...sectionBase, type: z.literal('githubStats'), props: githubStatsPropsSchema }),
  z.object({
    ...sectionBase,
    type: z.literal('featuredProjects'),
    props: featuredProjectsPropsSchema,
  }),
  z.object({ ...sectionBase, type: z.literal('socialLinks'), props: socialLinksPropsSchema }),
  z.object({ ...sectionBase, type: z.literal('contact'), props: contactPropsSchema }),
  z.object({ ...sectionBase, type: z.literal('footer'), props: footerPropsSchema }),
]) as unknown as z.ZodType<Section>;

export const projectConfigSchema = z.object({
  schemaVersion: z.literal(PROJECT_SCHEMA_VERSION).default(PROJECT_SCHEMA_VERSION),
  title: z.string().trim().min(1, 'A project title is required').max(MAX_TITLE_LENGTH),
  theme: themeSchema,
  sections: z.array(sectionSchema).min(1, 'Add at least one section').max(MAX_SECTIONS),
});

/** Defaults are derived from the schemas so validation and defaults cannot drift. */
export const defaultSectionProps: SectionPropsMap = {
  hero: heroPropsSchema.parse({}),
  intro: introPropsSchema.parse({}),
  about: aboutPropsSchema.parse({}),
  techStack: techStackPropsSchema.parse({}),
  githubStats: githubStatsPropsSchema.parse({}),
  featuredProjects: featuredProjectsPropsSchema.parse({}),
  socialLinks: socialLinksPropsSchema.parse({}),
  contact: contactPropsSchema.parse({}),
  footer: footerPropsSchema.parse({}),
};

export const defaultTheme = themeSchema.parse({});

export interface ValidationIssue {
  path: string;
  message: string;
}

export type ValidationResult<T> = { ok: true; data: T } | { ok: false; issues: ValidationIssue[] };

function toIssues(error: z.ZodError): ValidationIssue[] {
  return error.issues.map((issue) => ({
    path: issue.path.join('.') || '(root)',
    message: issue.message,
  }));
}

export function validateProjectConfig(input: unknown): ValidationResult<ProjectConfig> {
  const result = projectConfigSchema.safeParse(input);
  if (!result.success) return { ok: false, issues: toIssues(result.error) };
  return { ok: true, data: result.data as ProjectConfig };
}

export function parseProjectConfig(input: unknown): ProjectConfig {
  const result = validateProjectConfig(input);
  if (!result.ok) {
    const message = result.issues
      .slice(0, 3)
      .map((issue) => `${issue.path}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid project configuration. ${message}`);
  }
  return result.data;
}

export function validateSectionProps<K extends SectionType>(
  type: K,
  input: unknown,
): ValidationResult<SectionPropsMap[K]> {
  const result = sectionPropsSchemas[type].safeParse(input);
  if (!result.success) return { ok: false, issues: toIssues(result.error) };
  return { ok: true, data: result.data as SectionPropsMap[K] };
}

/** Basic, dependency-free Markdown structural validation used before publishing. */
export function validateMarkdown(markdown: string): {
  valid: boolean;
  errors: string[];
  warnings: string[];
} {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!markdown.trim()) errors.push('README is empty.');
  if (markdown.length > 120_000) errors.push('README exceeds 120,000 characters.');

  const fences = (markdown.match(/^```/gm) ?? []).length;
  if (fences % 2 !== 0) errors.push('Unbalanced code fences (```).');

  if (/<script\b/i.test(markdown)) errors.push('Script tags are not supported by GitHub.');
  if (/javascript:/i.test(markdown)) errors.push('javascript: links are not allowed.');
  if (/\son[a-z]+\s*=/i.test(markdown)) {
    warnings.push('Inline event handler attributes are stripped by GitHub.');
  }
  if (markdown.includes('\r\n')) warnings.push('Line endings will be normalized to LF.');
  if (!/^#/m.test(markdown) && !/<h1\b/i.test(markdown) && !/!\[|<img\b/i.test(markdown)) {
    warnings.push('No top-level heading found in this README.');
  }

  return { valid: errors.length === 0, errors, warnings };
}
