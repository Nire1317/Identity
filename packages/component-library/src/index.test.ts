import { describe, expect, it } from 'vitest';
import { projectConfigSchema } from '@profileforge/shared';
import {
  createProjectConfig,
  createSection,
  duplicateSection,
  officialTemplates,
  sectionList,
} from './index';

describe('component registry', () => {
  it('exposes all nine MVP components', () => {
    expect(sectionList.map((definition) => definition.meta.type)).toEqual([
      'hero',
      'intro',
      'about',
      'techStack',
      'githubStats',
      'featuredProjects',
      'socialLinks',
      'contact',
      'footer',
    ]);
    for (const definition of sectionList) {
      expect(definition.fields.length).toBeGreaterThan(0);
      expect(definition.defaultProps).toBeTruthy();
    }
  });

  it('creates sections with validated defaults', () => {
    const section = createSection('about');
    expect(section.type).toBe('about');
    expect(section.visible).toBe(true);
    expect(section.props.highlights.length).toBeGreaterThan(0);
  });

  it('duplicates a section with a new identity', () => {
    const section = createSection('featuredProjects');
    const copy = duplicateSection(section);
    expect(copy.id).not.toBe(section.id);
    expect(copy.props).toEqual(section.props);
    copy.props.projects.push({
      name: 'extra',
      description: '',
      url: '',
      language: '',
      stars: 0,
    });
    expect(section.props.projects).toHaveLength(2);
  });

  it('rejects invalid overrides', () => {
    expect(() => createSection('hero', { bannerStyle: 'nope' as never })).toThrow();
  });
});

describe('official templates', () => {
  it('ships the official templates as valid configurations', () => {
    expect(officialTemplates).toHaveLength(9);
    for (const template of officialTemplates) {
      const parsed = projectConfigSchema.safeParse(template.config);
      expect(parsed.success, `${template.slug} should validate`).toBe(true);
      expect(template.config.sections.length).toBeGreaterThan(2);
      expect(template.config.title).toBe(template.name);
    }
  });

  it('never hard-codes a GitHub username into statistics sections', () => {
    for (const template of officialTemplates) {
      for (const section of template.config.sections) {
        if (section.type === 'githubStats') {
          expect(section.props.username, `${template.slug} stats username`).toBe('');
        }
      }
    }
  });

  it('has unique slugs and section ids per template', () => {
    const slugs = new Set(officialTemplates.map((template) => template.slug));
    expect(slugs.size).toBe(officialTemplates.length);

    for (const template of officialTemplates) {
      const ids = new Set(template.config.sections.map((section) => section.id));
      expect(ids.size).toBe(template.config.sections.length);
    }
  });

  it('builds a default project config', () => {
    const config = createProjectConfig('My profile');
    expect(config.title).toBe('My profile');
    expect(config.sections.length).toBe(8);
    expect(config.sections[0]?.type).toBe('hero');
  });
});
