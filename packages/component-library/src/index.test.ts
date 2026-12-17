import { describe, expect, it } from 'vitest';
import {
  DEFAULT_THEME,
  DEVICON_VERSION,
  projectConfigSchema,
  resolveTech,
  techStackAssetFilename,
} from '@profileforge/shared';
import {
  createProjectConfig,
  createRenderContext,
  createSection,
  duplicateSection,
  getSectionDefinition,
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

  it('renders the tech stack as real logo icons, falling back to badges for unknown tools', () => {
    const section = createSection('techStack', {
      style: 'icons',
      groups: [{ label: '', items: ['React Native', 'Supabase', 'Expo', 'Linux'] }],
    });
    const ctx = createRenderContext(DEFAULT_THEME, (name) => `assets/${name}`, {
      sectionId: section.id,
    });
    const markdown = getSectionDefinition('techStack').render(section.props, ctx);

    // One generated image of logo tiles per group, published next to the README.
    expect(markdown).toContain(
      `<img src="assets/${techStackAssetFilename(section.id, 0)}" alt="React Native, Supabase, Expo"`,
    );
    expect(markdown).not.toContain('skillicons.dev');
    // A technology without a bundled logo is kept as a compact shields.io badge instead of dropped.
    expect(markdown).toContain('https://img.shields.io/badge/Linux-FCC624?style=flat-square');
  });

  it('defaults new tech stacks to the devicon logo row', () => {
    const section = createSection('techStack');
    expect(section.props.style).toBe('logos');
  });

  it('renders the logo row as left-aligned 40x40 devicon images', () => {
    const section = createSection('techStack', {
      style: 'logos',
      groups: [{ label: '', items: ['React', 'React Native', 'Git', 'Stripe'] }],
    });
    const ctx = createRenderContext(DEFAULT_THEME, (name) => name, { sectionId: section.id });
    const markdown = getSectionDefinition('techStack').render(section.props, ctx);
    const cdn = `https://cdn.jsdelivr.net/npm/devicon@${DEVICON_VERSION}/icons`;
    expect(markdown).toContain('<p align="left">');
    expect(markdown).toContain(
      `<img src="${cdn}/react/react-original-wordmark.svg" alt="React" title="React" width="40" height="40"/>`,
    );
    expect(markdown).toContain(`${cdn}/react/react-original.svg" alt="React Native"`);
    expect(markdown).toContain(`${cdn}/git/git-original.svg"`);
    // Stripe is not in devicon, so it stays visible as a badge.
    expect(markdown).toContain('https://img.shields.io/badge/Stripe-635BFF?style=flat-square');
  });

  it('gives badge logos a colour that contrasts with the badge background', () => {
    const section = createSection('techStack', {
      style: 'badges',
      groups: [{ label: '', items: ['TypeScript', 'JavaScript'] }],
    });
    const ctx = createRenderContext(DEFAULT_THEME, (name) => name, { sectionId: section.id });
    const markdown = getSectionDefinition('techStack').render(section.props, ctx);
    // Without logoColor shields.io draws the blue TypeScript logo on its blue badge.
    expect(markdown).toContain('TypeScript-3178C6?style=for-the-badge&amp;logo=typescript&amp;logoColor=white');
    expect(markdown).toContain('JavaScript-F7DF1E?style=for-the-badge&amp;logo=javascript&amp;logoColor=111111');
  });
});

describe('official templates', () => {
  it('ships the official templates as valid configurations', () => {
    expect(officialTemplates).toHaveLength(11);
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

  it('uses real logo icons for every technology listed in a template', () => {
    for (const template of officialTemplates) {
      for (const section of template.config.sections) {
        if (section.type !== 'techStack') continue;
        expect(section.props.style, `${template.slug} tech style`).toBe('logos');
        for (const item of section.props.groups.flatMap((group) => group.items)) {
          expect(resolveTech(item).devicon, `${template.slug}: ${item} needs a logo`).toBeTruthy();
        }
      }
    }
  });

  it('builds a default project config', () => {
    const config = createProjectConfig('My profile');
    expect(config.title).toBe('My profile');
    expect(config.sections.length).toBe(8);
    expect(config.sections[0]?.type).toBe('hero');
  });
});
