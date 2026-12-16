import { useMemo } from 'react';
import { svgToDataUri, type AssetSpec } from '@profileforge/asset-generator';
import {
  buildReadme,
  renderSectionMarkdown,
  type GenerateResult,
} from '@profileforge/markdown-engine';
import type { ProjectConfig, Section } from '@profileforge/shared';

/**
 * Templates leave the GitHub statistics username empty so the signed-in user's login is used.
 * Previews shown before anyone signs in (gallery, landing page) fill it with a sample account.
 */
export const SAMPLE_GITHUB_USERNAME = 'octocat';

export interface PreviewResult extends GenerateResult {
  assetUrls: Map<string, string>;
}

const EMPTY: PreviewResult = {
  markdown: '',
  assets: [],
  errors: [],
  warnings: [],
  assetUrls: new Map(),
};

function errorResult(error: unknown): PreviewResult {
  return {
    ...EMPTY,
    errors: [error instanceof Error ? error.message : 'Could not render this configuration.'],
  };
}

/**
 * The live preview is derived from the same engine used for export and publishing.
 * Assets are inlined as data URIs so nothing depends on a hosted file while editing.
 */
export function generatePreview(config: ProjectConfig | null, username?: string): PreviewResult {
  if (!config) return EMPTY;
  try {
    const result = buildReadme(config, { assetMode: 'inline', username });
    const assetUrls = new Map<string, string>(
      result.assets.map((asset: AssetSpec) => [asset.filename, svgToDataUri(asset.content)]),
    );
    return { ...result, assetUrls };
  } catch (error) {
    return errorResult(error);
  }
}

export function usePreview(config: ProjectConfig | null, username?: string): PreviewResult {
  return useMemo(() => generatePreview(config, username), [config, username]);
}

/** Renders one editor card without re-running the whole document. */
export function sectionPreviewMarkdown(
  section: Section,
  config: ProjectConfig,
  assetUrls: Map<string, string>,
  username?: string,
): string {
  try {
    return renderSectionMarkdown(
      section,
      config,
      (filename) => assetUrls.get(filename) ?? filename,
      username,
    );
  } catch {
    return `> This section could not be rendered. Check its fields for invalid values.`;
  }
}
