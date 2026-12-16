import { collectProjectAssets, svgToDataUri, type AssetSpec } from '@profileforge/asset-generator';
import {
  createRenderContext,
  sectionDefinitions,
  type SectionDefinition,
} from '@profileforge/component-library';
import {
  isSafeUrl,
  stripControlChars,
  validateMarkdown,
  type AnySectionProps,
  type ProjectConfig,
  type Section,
} from '@profileforge/shared';

export type AssetMode = 'relative' | 'url' | 'inline';

export interface GenerateOptions {
  /** `relative` for exports, `url` for publishing, `inline` for the live preview. */
  assetMode?: AssetMode;
  /** Base URL used when `assetMode` is `url` (for example a raw.githubusercontent.com path). */
  assetBaseUrl?: string;
  /** GitHub login used when a stats section leaves its username empty. */
  username?: string;
}

export interface GenerateResult {
  markdown: string;
  assets: AssetSpec[];
  errors: string[];
  warnings: string[];
}

const ASSET_MODES: AssetMode[] = ['relative', 'url', 'inline'];

function normalizeBaseUrl(base: string | undefined): string {
  const trimmed = (base ?? '').trim().replace(/\/+$/, '');
  if (!isSafeUrl(trimmed)) {
    throw new Error('A valid absolute assetBaseUrl is required when assetMode is "url".');
  }
  return trimmed;
}

function encodeAssetPath(filename: string): string {
  return filename
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

/**
 * Convert a structured config into GitHub-flavored Markdown.
 * This is the only place where section output is assembled; the editor never builds Markdown.
 */
export function buildReadme(config: ProjectConfig, options: GenerateOptions = {}): GenerateResult {
  const assetMode = options.assetMode ?? 'relative';
  if (!ASSET_MODES.includes(assetMode)) {
    throw new Error(`Unsupported asset mode: ${String(assetMode)}`);
  }

  const assets = collectProjectAssets(config);
  const assetMap = new Map(assets.map((asset) => [asset.filename, asset]));
  const baseUrl = assetMode === 'url' ? normalizeBaseUrl(options.assetBaseUrl) : '';

  const assetUrl = (filename: string): string => {
    if (assetMode === 'url') return `${baseUrl}/${encodeAssetPath(filename)}`;
    if (assetMode === 'inline') {
      const asset = assetMap.get(filename);
      return asset ? svgToDataUri(asset.content) : '';
    }
    return encodeAssetPath(filename);
  };

  const blocks: string[] = [];
  for (const section of config.sections) {
    if (!section.visible) continue;
    blocks.push(renderSectionMarkdown(section, config, assetUrl, options.username));
  }

  const markdown = `${blocks.filter((block) => block.trim()).join('\n\n')}\n`;
  const validation = validateMarkdown(markdown);

  return {
    markdown: stripControlChars(markdown),
    assets,
    errors: validation.errors,
    warnings: validation.warnings,
  };
}

export function generateMarkdown(config: ProjectConfig, options: GenerateOptions = {}): string {
  return buildReadme(config, options).markdown;
}

export function renderSectionMarkdown(
  section: Section,
  config: ProjectConfig,
  assetUrl: (filename: string) => string,
  username?: string,
): string {
  if (!section.visible) return '';
  const definition = sectionDefinitions[section.type] as SectionDefinition;
  const context = createRenderContext(config.theme, assetUrl, {
    sectionId: section.id,
    username,
  });
  return definition.render(section.props as AnySectionProps, context);
}
