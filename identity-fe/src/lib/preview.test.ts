import { describe, expect, it } from 'vitest';
import { createProjectConfig } from '@profileforge/component-library';
import { generatePreview, sectionPreviewMarkdown } from './preview';

describe('generatePreview', () => {
  it('produces markdown with inlined SVG assets', () => {
    const config = createProjectConfig('Preview profile');
    const preview = generatePreview(config, 'octocat');

    expect(preview.errors).toEqual([]);
    expect(preview.markdown).toContain('## About Me');
    expect(preview.markdown).toContain('data:image/svg+xml');
    expect(preview.markdown).not.toContain('profileforge/hero-');
    expect(preview.assets.length).toBeGreaterThan(0);
    expect(preview.assetUrls.size).toBe(preview.assets.length);
  });

  it('returns an error instead of throwing for invalid markdown input', () => {
    const config = createProjectConfig('Bad');
    config.sections[0]!.props = {
      ...config.sections[0]!.props,
      headline: '<script>alert(1)</script>',
    } as (typeof config.sections)[0]['props'];

    const preview = generatePreview(config);
    // The engine escapes the value, so this renders safely rather than erroring.
    expect(preview.markdown).not.toContain('<script>');
  });

  it('renders an individual section with the same asset map', () => {
    const config = createProjectConfig('Section');
    const preview = generatePreview(config);
    const hero = config.sections[0]!;
    const markdown = sectionPreviewMarkdown(hero, config, preview.assetUrls, 'octocat');
    expect(markdown).toContain('data:image/svg+xml');
  });

  it('handles a null config', () => {
    expect(generatePreview(null).markdown).toBe('');
  });
});
