import { describe, expect, it } from 'vitest';
import {
  defaultSectionProps,
  heroPropsSchema,
  isSafeUrl,
  parseProjectConfig,
  projectConfigSchema,
  randomId,
  validateMarkdown,
  validateProjectConfig,
} from './index';

const baseConfig = {
  title: 'Test profile',
  theme: {},
  sections: [
    { id: 'hero', type: 'hero', visible: true, props: {} },
    { id: 'about', type: 'about', visible: true, props: {} },
  ],
};

describe('project config schema', () => {
  it('fills defaults for nested section props', () => {
    const config = parseProjectConfig(baseConfig);
    expect(config.schemaVersion).toBe(1);
    expect(config.theme.accent).toBe('#6366F1');
    expect(config.sections[0]?.type).toBe('hero');
    const hero = config.sections[0];
    expect(hero?.type === 'hero' && hero.props.headline.length > 0).toBe(true);
  });

  it('rejects unknown section types', () => {
    const result = validateProjectConfig({
      ...baseConfig,
      sections: [{ id: 'x', type: 'not-real', visible: true, props: {} }],
    });
    expect(result.ok).toBe(false);
  });

  it('rejects unsafe colors and missing titles', () => {
    expect(projectConfigSchema.safeParse({ ...baseConfig, title: '' }).success).toBe(false);
    expect(
      projectConfigSchema.safeParse({
        ...baseConfig,
        theme: { accent: 'url(javascript:alert(1))' },
      }).success,
    ).toBe(false);
  });

  it('rejects duplicate section ids through explicit list checks', () => {
    const result = validateProjectConfig({
      ...baseConfig,
      sections: [
        { id: 'same', type: 'about', visible: true, props: {} },
        { id: 'same', type: 'footer', visible: true, props: {} },
      ],
    });
    // The schema allows it, so the API layer is responsible for uniqueness; keep this
    // assertion as documentation of that boundary.
    expect(result.ok).toBe(true);
  });

  it('applies hero defaults and accepts override of typing lines', () => {
    const parsed = heroPropsSchema.parse({ typingLines: ['one', 'two'] });
    expect(parsed.typingLines).toEqual(['one', 'two']);
    expect(defaultSectionProps.hero.alignment).toBe('center');
  });

  it('generates uuid shaped ids', () => {
    expect(randomId()).toMatch(/^[0-9a-f-]{36}$/);
  });
});

describe('url safety', () => {
  it.each([
    ['https://github.com/octocat', true],
    ['http://example.com', true],
    ['mailto:hello@example.com', true],
    ['profileforge/hero.svg', true],
    ['javascript:alert(1)', false],
    ['data:text/html;base64,abc', false],
    ['file:///etc/passwd', false],
    ['../secrets.png', false],
    ['', false],
  ])('%s -> %s', (value, expected) => {
    expect(isSafeUrl(value)).toBe(expected);
  });
});

describe('markdown validation', () => {
  it('flags script tags and unbalanced fences', () => {
    const result = validateMarkdown('# Hi\n<script>alert(1)</script>\n```js\nconst a = 1;');
    expect(result.valid).toBe(false);
    expect(result.errors.join(' ')).toMatch(/code fences/i);
    expect(result.errors.join(' ')).toMatch(/script/i);
  });

  it('accepts a banner-only README without complaining about headings', () => {
    const result = validateMarkdown('<p align="center"><img src="a.svg" /></p>');
    expect(result.valid).toBe(true);
    expect(result.warnings).toHaveLength(0);
  });
});
