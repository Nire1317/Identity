import { describe, expect, it } from 'vitest';
import {
  createProjectConfig,
  createSection,
  officialTemplates,
} from '@profileforge/component-library';
import type { ProjectConfig } from '@profileforge/shared';
import { buildReadme, generateMarkdown, importMarkdown } from './index';

function configWith(sections: ProjectConfig['sections']): ProjectConfig {
  return createProjectConfig('Test profile', { sections });
}

describe('markdown generation', () => {
  it('keeps component order and skips hidden sections', () => {
    const config = configWith([
      createSection('hero', { bannerStyle: 'none', headline: 'First' }, 'a'),
      createSection('about', { heading: 'Second' }, 'b'),
      { ...createSection('about', { heading: 'Hidden' }, 'c'), visible: false },
      createSection('footer', { text: 'Last', showAttribution: false }, 'd'),
    ]);
    const markdown = generateMarkdown(config, { assetMode: 'relative' });
    expect(markdown.indexOf('First')).toBeLessThan(markdown.indexOf('Second'));
    expect(markdown.indexOf('Second')).toBeLessThan(markdown.indexOf('Last'));
    expect(markdown).not.toContain('Hidden');
  });

  it('generates no warnings or errors for official templates', () => {
    for (const template of officialTemplates) {
      const result = buildReadme(template.config, { assetMode: 'relative' });
      expect(result.errors, `${template.slug}: ${result.errors.join(', ')}`).toHaveLength(0);
      // A template ships SVG assets when its hero draws a banner or its tech stack shows logo
      // tiles; templates with neither produce none.
      const hasGeneratedArt = template.config.sections.some(
        (section) =>
          section.visible &&
          ((section.type === 'hero' &&
            (section.props as { bannerStyle?: string }).bannerStyle !== 'none') ||
            (section.type === 'techStack' &&
              (section.props as { style?: string }).style === 'icons')),
      );
      expect(result.assets.length > 0, template.slug).toBe(hasGeneratedArt);
      expect(result.markdown, template.slug).not.toContain('skillicons.dev');
    }
  });

  it('builds asset URLs from a raw GitHub base URL', () => {
    const config = configWith([createSection('hero', { bannerStyle: 'gradient' }, 'hero-1')]);
    const markdown = generateMarkdown(config, {
      assetMode: 'url',
      assetBaseUrl: 'https://raw.githubusercontent.com/octocat/octocat/main',
    });
    expect(markdown).toContain(
      'https://raw.githubusercontent.com/octocat/octocat/main/profileforge/hero-hero-1.svg',
    );
  });

  it('rejects unsafe asset base URLs', () => {
    const config = configWith([createSection('hero')]);
    expect(() =>
      generateMarkdown(config, { assetMode: 'url', assetBaseUrl: 'javascript:alert(1)' }),
    ).toThrow(/assetBaseUrl/);
  });

  it('inlines generated SVGs for preview', () => {
    const config = configWith([createSection('hero', { bannerStyle: 'typing' }, 'hero-1')]);
    const markdown = generateMarkdown(config, { assetMode: 'inline' });
    expect(markdown).toContain('data:image/svg+xml;base64,');
  });
});

describe('content safety', () => {
  it('escapes HTML and neutralizes unsafe links', () => {
    const config = configWith([
      createSection(
        'hero',
        { bannerStyle: 'none', headline: '<script>alert(1)</script>', tagline: 'Hi' },
        'hero-1',
      ),
      createSection(
        'socialLinks',
        {
          links: [{ platform: 'website', url: 'javascript:alert(1)', label: '' }],
        },
        'social-1',
      ),
    ]);
    const markdown = generateMarkdown(config, { assetMode: 'relative' });
    expect(markdown).not.toContain('<script>');
    expect(markdown).not.toContain('javascript:alert');
  });

  it('escapes table pipes in project names', () => {
    const config = configWith([
      createSection(
        'featuredProjects',
        {
          layout: 'table',
          projects: [
            {
              name: 'a | b',
              description: 'pipe | description',
              url: 'https://github.com/octocat/x',
              language: 'TypeScript',
              stars: 1,
            },
          ],
        },
        'projects-1',
      ),
    ]);
    const markdown = generateMarkdown(config);
    const row = markdown.split('\n').find((line) => line.includes('a \\| b'));
    expect(row).toBeDefined();
    expect(row).toContain('pipe \\| description');
    expect(row?.replace(/\\\|/g, '').split('|')).toHaveLength(5);
  });
});

describe('markdown import', () => {
  it('maps headings to sections and extracts badges, projects, and stats', () => {
    const source = `# Ada Lovelace

I write programs for analytical engines.

## About Me

Mathematician and first programmer.

## Tech Stack

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6)

## Featured Projects

- [Analytical Engine](https://github.com/ada/engine) — notes and programs

## GitHub

![stats](https://github-readme-stats.vercel.app/api?username=ada)

## Contact

Reach me at ada@example.com
`;
    const config = importMarkdown(source);
    const types = config.sections.map((section) => section.type);
    expect(types[0]).toBe('hero');
    expect(types).toContain('about');
    expect(types).toContain('techStack');
    expect(types).toContain('featuredProjects');
    expect(types).toContain('contact');

    const tech = config.sections.find((section) => section.type === 'techStack');
    expect(tech?.type === 'techStack' && tech.props.groups[0]?.items).toContain('TypeScript');

    const projects = config.sections.find((section) => section.type === 'featuredProjects');
    expect(projects?.type === 'featuredProjects' && projects.props.projects[0]?.name).toBe(
      'Analytical Engine',
    );

    const stats = config.sections.find((section) => section.type === 'githubStats');
    expect(stats?.type === 'githubStats' && stats.props.username).toBe('ada');

    const contact = config.sections.find((section) => section.type === 'contact');
    expect(contact?.type === 'contact' && contact.props.email).toBe('ada@example.com');
  });

  it('imports an empty document as a safe default project', () => {
    const config = importMarkdown('   ');
    expect(config.sections.length).toBeGreaterThan(0);
    expect(config.title).toBe('Imported profile');
  });

  it('round-trips generated markdown without crashing', () => {
    const config = officialTemplates[1]!.config;
    const markdown = generateMarkdown(config);
    const imported = importMarkdown(markdown, { title: config.title });
    expect(imported.sections.length).toBeGreaterThan(1);
  });
});
