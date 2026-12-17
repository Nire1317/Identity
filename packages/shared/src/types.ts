/**
 * Core domain types for Identity.
 *
 * A project is a structured `ProjectConfig`; Markdown is always derived from it.
 * Types are kept hand-written for readable editor DX, while `schemas.ts` validates
 * untrusted input at every boundary (API, import, publish).
 */

export const PROJECT_SCHEMA_VERSION = 1 as const;
export const MAX_SECTIONS = 30;
export const MAX_TITLE_LENGTH = 120;
export const MAX_TEXT_LENGTH = 4000;
export const MAX_URL_LENGTH = 2048;

export type ThemeMode = 'dark' | 'light';
export type FontFamily = 'sans' | 'serif' | 'mono';
export type Alignment = 'left' | 'center';

export interface Theme {
  mode: ThemeMode;
  accent: string;
  accentSecondary: string;
  background: string;
  surface: string;
  text: string;
  muted: string;
  font: FontFamily;
}

export const SECTION_TYPES = [
  'hero',
  'intro',
  'about',
  'techStack',
  'githubStats',
  'featuredProjects',
  'socialLinks',
  'contact',
  'footer',
] as const;

export type SectionType = (typeof SECTION_TYPES)[number];

/* ------------------------------------------------------------------------------------------ */
/* Section props                                                                               */
/* ------------------------------------------------------------------------------------------ */

export interface HeroProps {
  headline: string;
  subtitle: string;
  tagline: string;
  alignment: Alignment;
  bannerStyle: 'gradient' | 'typing' | 'none';
  typingLines: string[];
}

export interface IntroProps {
  heading: string;
  text: string;
  alignment: Alignment;
  imageUrl: string;
  imageAlt: string;
  imageWidth: number;
}

export interface AboutProps {
  heading: string;
  bio: string;
  highlights: string[];
  layout: 'paragraph' | 'bullets' | 'both';
  alignment: Alignment;
}

export interface TechGroup {
  label: string;
  items: string[];
}

export interface TechStackProps {
  heading: string;
  /** `icons` renders real logo tiles (skillicons.dev); the others use shields.io or text. */
  style: 'logos' | 'icons' | 'badges' | 'flat' | 'list';
  groups: TechGroup[];
}

export interface GitHubStatsProps {
  heading: string;
  username: string;
  cards: Array<'stats' | 'languages' | 'streak' | 'trophies' | 'activity'>;
  theme: 'dark' | 'light' | 'radical' | 'tokyonight' | 'gruvbox';
  hideBorder: boolean;
  layout: 'row' | 'column';
}

export interface ProjectItem {
  name: string;
  description: string;
  url: string;
  language: string;
  stars: number;
}

export interface FeaturedProjectsProps {
  heading: string;
  layout: 'list' | 'table' | 'cards';
  projects: ProjectItem[];
}

export interface SocialLink {
  platform: string;
  url: string;
  label: string;
}

export interface SocialLinksProps {
  heading: string;
  style: 'badges' | 'compact' | 'list';
  links: SocialLink[];
}

export interface ContactProps {
  heading: string;
  message: string;
  email: string;
  calendarUrl: string;
  alignment: Alignment;
}

export interface FooterProps {
  text: string;
  alignment: Alignment;
  showYear: boolean;
  showAttribution: boolean;
}

export interface SectionPropsMap {
  hero: HeroProps;
  intro: IntroProps;
  about: AboutProps;
  techStack: TechStackProps;
  githubStats: GitHubStatsProps;
  featuredProjects: FeaturedProjectsProps;
  socialLinks: SocialLinksProps;
  contact: ContactProps;
  footer: FooterProps;
}

export type AnySectionProps = SectionPropsMap[SectionType];

export type Section = {
  [K in SectionType]: {
    id: string;
    type: K;
    visible: boolean;
    props: SectionPropsMap[K];
  };
}[SectionType];

export type SectionOfType<K extends SectionType> = Extract<Section, { type: K }>;

export type ProjectConfig = {
  schemaVersion: typeof PROJECT_SCHEMA_VERSION;
  title: string;
  theme: Theme;
  sections: Section[];
};

/* ------------------------------------------------------------------------------------------ */
/* Defaults (mirrors schemas.ts, which is the source of truth for defaults)                    */
/* ------------------------------------------------------------------------------------------ */

export const DEFAULT_THEME: Theme = {
  mode: 'dark',
  accent: '#6366F1',
  accentSecondary: '#22D3EE',
  background: '#0B1120',
  surface: '#111827',
  text: '#E5E7EB',
  muted: '#94A3B8',
  font: 'sans',
};

export const LIGHT_THEME: Theme = {
  mode: 'light',
  accent: '#4F46E5',
  accentSecondary: '#0891B2',
  background: '#FFFFFF',
  surface: '#F8FAFC',
  text: '#0F172A',
  muted: '#475569',
  font: 'sans',
};

export const FONT_STACKS: Record<FontFamily, string> = {
  sans: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif',
  serif: 'Georgia, Cambria, "Times New Roman", Times, serif',
  mono: '"JetBrains Mono", "Fira Code", ui-monospace, SFMono-Regular, Menlo, monospace',
};

/* ------------------------------------------------------------------------------------------ */
/* Editor metadata types (consumed by the web builder and component library)                   */
/* ------------------------------------------------------------------------------------------ */

export type FieldType =
  | 'text'
  | 'textarea'
  | 'color'
  | 'select'
  | 'toggle'
  | 'range'
  | 'number'
  | 'stringList'
  | 'checkboxGroup'
  | 'objectList';

export interface SelectOption {
  label: string;
  value: string;
}

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  placeholder?: string;
  help?: string;
  options?: SelectOption[];
  min?: number;
  max?: number;
  step?: number;
  itemFields?: FieldDef[];
  itemLabelKey?: string;
  addLabel?: string;
  /** Text, textarea and list fields show an emoji picker unless this is false (URLs, emails…). */
  emoji?: boolean;
  /** `tech`: suggest catalog technologies and show each entry's logo. */
  suggest?: 'tech';
}

export type SectionCategory = 'Header' | 'Content' | 'Showcase' | 'Connect';

export interface SectionMeta {
  type: SectionType;
  name: string;
  description: string;
  category: SectionCategory;
  icon: string;
}
