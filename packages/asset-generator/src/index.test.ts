import { describe, expect, it } from 'vitest';
import {
  defaultSectionProps,
  defaultTheme,
  type ProjectConfig,
  type Section,
} from '@profileforge/shared';
import { collectProjectAssets, heroBannerSvg, badgeSvg, svgToDataUri } from './index';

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
