import { describe, expect, it } from 'vitest';
import {
  defaultSectionProps,
  defaultTheme,
  resolveTech,
  TECH_CATALOG,
  type ProjectConfig,
  type Section,
} from '@profileforge/shared';
import {
  collectProjectAssets,
  hasTechIcon,
  heroBannerSvg,
  badgeSvg,
  scopeSvgIds,
  svgToDataUri,
  techIconSvg,
  techStackSvg,
} from './index';

const theme = defaultTheme;

function makeConfig(): ProjectConfig {
  const sections: Section[] = [
    { id: 'hero-1', type: 'hero', visible: true, props: { ...defaultSectionProps.hero } },
    { id: 'footer-1', type: 'footer', visible: true, props: { ...defaultSectionProps.footer } },
  ];
  return { schemaVersion: 1, title: 'Assets', theme, sections };
}

function options(overrides: Partial<Parameters<typeof heroBannerSvg>[0]> = {}) {
  return {
    title: 'Hello world',
    subtitle: 'A profile banner',
    accent: theme.accent,
    accentSecondary: theme.accentSecondary,
    background: theme.background,
    text: theme.text,
    muted: theme.muted,
    font: theme.font,
    ...overrides,
  };
}

describe('hero banner', () => {
  it('produces a standalone SVG with accessible alt text', () => {
    const svg = heroBannerSvg(options());
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('role="img"');
    expect(svg).toContain('Hello world');
    expect(svg.endsWith('</svg>\n')).toBe(true);
  });

  it('keeps the accent bar below a subtitle when the title wraps', () => {
    const svg = heroBannerSvg(
      options({
        title: 'Building apps that live in your pocket.',
        subtitle: 'Mobile developer shipping cross-platform apps.',
      }),
    );
    const textYs = [...svg.matchAll(/<text x="64" y="(\d+)"/g)].map((match) => Number(match[1]));
    const barY = Number(/<rect x="64" y="(\d+)" width="\d+" height="4"/.exec(svg)?.[1]);
    expect(textYs).toHaveLength(3);
    expect(barY).toBeGreaterThan(Math.max(...textYs) + 10);
  });

  it('escapes user text and rejects unsafe colors', () => {
    const svg = heroBannerSvg(
      options({
        title: '<script>alert(1)</script>',
        accent: 'url(javascript:alert(1))',
      }),
    );
    expect(svg).not.toContain('<script>');
    expect(svg).toContain('&lt;script&gt;');
    expect(svg).toContain('#6366F1');
  });
});

describe('badges and data uris', () => {
  it('renders a badge with label and value', () => {
    const svg = badgeSvg({ label: 'build', value: 'passing', color: '#16A34A' });
    expect(svg).toContain('build');
    expect(svg).toContain('passing');
    expect(svg).toContain('#16A34A');
  });

  it('encodes svg as a data uri', () => {
    const uri = svgToDataUri('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
    expect(uri.startsWith('data:image/svg+xml;base64,')).toBe(true);
  });
});

describe('tech stack icons', () => {
  it('bundles an SVG for every icon the catalog uses', () => {
    for (const entry of TECH_CATALOG) {
      if (!entry.icon) continue;
      expect(hasTechIcon(entry.icon), `${entry.name} -> ${entry.icon}`).toBe(true);
      expect(techIconSvg(entry.icon, 'dark')!.startsWith('<svg')).toBe(true);
    }
  });

  it('gives each placed icon its own ids so clip paths do not collide', () => {
    const scoped = scopeSvgIds(
      '<svg><g clip-path="url(#a)"><use href="#b"/></g><defs><clipPath id="a"/></defs></svg>',
      't1-',
    );
    expect(scoped).toContain('clip-path="url(#t1-a)"');
    expect(scoped).toContain('href="#t1-b"');
    expect(scoped).toContain('id="t1-a"');

    const svg = techStackSvg([resolveTech('React'), resolveTech('Supabase')], 'dark');
    const ids = [...svg.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(svg).not.toMatch(/<script|\son[a-z]+=/i);
  });

  it('uses the dark logo variant on dark themes', () => {
    expect(techIconSvg('nextjs', 'dark')).toContain('#fff');
    expect(techIconSvg('nextjs', 'light')).toContain('#000');
  });
});

describe('project asset collection', () => {
  it('collects hero and divider assets with stable filenames', () => {
    const config = makeConfig();
    const assets = collectProjectAssets(config);
    expect(assets.some((asset) => asset.filename.includes('hero-'))).toBe(true);
    expect(assets.some((asset) => asset.filename === 'profileforge/divider.svg')).toBe(true);
    expect(assets.every((asset) => asset.contentType === 'image/svg+xml')).toBe(true);

    const again = collectProjectAssets(config);
    expect(again.map((asset) => asset.filename)).toEqual(assets.map((asset) => asset.filename));
  });

  it('draws one tech-stack image per group that has logo icons', () => {
    const config = makeConfig();
    config.sections.push({
      id: 'stack-1',
      type: 'techStack',
      visible: true,
      props: {
        heading: 'Stack',
        style: 'icons',
        groups: [
          { label: 'Mobile', items: ['React Native', 'Expo', 'Supabase'] },
          { label: 'Only badges', items: ['Linux', 'Some Unknown Tool'] },
        ],
      },
    });
    const assets = collectProjectAssets(config);
    const stack = assets.filter((asset) => asset.filename.startsWith('profileforge/stack-'));
    expect(stack.map((asset) => asset.filename)).toEqual(['profileforge/stack-stack-1-0.svg']);
    const svg = stack[0]!.content;
    expect(svg).toContain('aria-label="React Native, Expo, Supabase"');
    expect(svg.match(/<rect /g)).toHaveLength(3);

    config.sections[2] = { ...config.sections[2]!, props: { ...config.sections[2]!.props, style: 'badges' } } as Section;
    expect(collectProjectAssets(config).some((asset) => asset.filename.includes('stack-'))).toBe(
      false,
    );
  });

  it('omits assets for hidden sections', () => {
    const config = makeConfig();
    config.sections = config.sections.map((section) =>
      section.type === 'hero' ? { ...section, visible: false } : section,
    );
    expect(collectProjectAssets(config).some((asset) => asset.filename.includes('hero-'))).toBe(
      false,
    );
  });
});
