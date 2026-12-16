import {
  SECTION_TYPES,
  sectionPropsSchemas,
  type SectionMeta,
  type SectionOfType,
  type SectionPropsMap,
  type SectionType,
} from '@profileforge/shared';
import { aboutDefinition } from './sections/about';
import { contactDefinition } from './sections/contact';
import { featuredProjectsDefinition } from './sections/featured-projects';
import { footerDefinition } from './sections/footer';
import { githubStatsDefinition } from './sections/github-stats';
import { heroDefinition } from './sections/hero';
import { introDefinition } from './sections/intro';
import { socialLinksDefinition } from './sections/social-links';
import { techStackDefinition } from './sections/tech-stack';
import { randomId } from '@profileforge/shared';
import type { SectionDefinition, SectionDefinitionMap } from './types';

export const sectionDefinitions: SectionDefinitionMap = {
  hero: heroDefinition,
  intro: introDefinition,
  about: aboutDefinition,
  techStack: techStackDefinition,
  githubStats: githubStatsDefinition,
  featuredProjects: featuredProjectsDefinition,
  socialLinks: socialLinksDefinition,
  contact: contactDefinition,
  footer: footerDefinition,
};

/** Ordered catalog used by the builder palette. */
export const sectionList: SectionDefinition[] = SECTION_TYPES.map(
  (type) => sectionDefinitions[type],
) as unknown as SectionDefinition[];

export const sectionMetas: SectionMeta[] = sectionList.map((definition) => definition.meta);

export function getSectionDefinition<K extends SectionType>(type: K): SectionDefinition<K> {
  return sectionDefinitions[type];
}

function clone<T>(value: T): T {
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value)) as T;
}

export function createSection<K extends SectionType>(
  type: K,
  overrides: Partial<SectionPropsMap[K]> = {},
  id: string = randomId(),
): SectionOfType<K> {
  const definition = sectionDefinitions[type];
  const merged = { ...clone(definition.defaultProps), ...overrides };
  const props = sectionPropsSchemas[type].parse(merged) as SectionPropsMap[K];
  return { id, type, visible: true, props } as SectionOfType<K>;
}

/** Duplicate keeps content but must receive a fresh id so asset filenames stay unique. */
export function duplicateSection<K extends SectionType>(
  section: SectionOfType<K>,
): SectionOfType<K> {
  return {
    id: randomId(),
    type: section.type,
    visible: section.visible,
    props: clone(section.props),
  } as SectionOfType<K>;
}
