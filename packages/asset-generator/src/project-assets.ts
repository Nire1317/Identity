import {
  footerAssetFilename,
  heroAssetFilename,
  splitTechItems,
  techStackAssetFilename,
  typingAssetFilename,
  type ProjectConfig,
  type Theme,
  type HeroProps,
} from '@profileforge/shared';
import { dividerSvg, heroBannerSvg, safeColor, typingBannerSvg } from './svg';
import { techStackSvg } from './tech-stack';

export interface AssetSpec {
  filename: string;
  content: string;
  contentType: 'image/svg+xml';
}

export function bannerOptionsFromTheme(
  theme: Theme,
  hero: Pick<HeroProps, 'headline' | 'subtitle'>,
): {
  title: string;
  subtitle: string;
  accent: string;
  accentSecondary: string;
  background: string;
  text: string;
  muted: string;
  font: Theme['font'];
} {
  return {
    title: hero.headline,
    subtitle: hero.subtitle,
    accent: safeColor(theme.accent),
    accentSecondary: safeColor(theme.accentSecondary, '#22D3EE'),
    background: safeColor(theme.background, '#0B1120'),
    text: safeColor(theme.text, '#E5E7EB'),
    muted: safeColor(theme.muted, '#94A3B8'),
    font: theme.font,
  };
}

/**
 * Deterministic list of SVG files a project needs. Filenames are stable per section id,
 * so re-publishing updates the same files instead of creating new ones.
 */
export function collectProjectAssets(config: ProjectConfig): AssetSpec[] {
  const assets = new Map<string, AssetSpec>();

  for (const section of config.sections) {
    if (!section.visible) continue;

    if (section.type === 'hero') {
      const base = bannerOptionsFromTheme(config.theme, {
        headline: section.props.headline,
        subtitle: section.props.subtitle,
      });
      if (section.props.bannerStyle === 'gradient') {
        assets.set(heroAssetFilename(section.id), {
          filename: heroAssetFilename(section.id),
          content: heroBannerSvg(base),
          contentType: 'image/svg+xml',
        });
      }
      if (section.props.bannerStyle === 'typing') {
        assets.set(typingAssetFilename(section.id), {
          filename: typingAssetFilename(section.id),
          content: typingBannerSvg({
            ...base,
            subtitle: '',
            lines: section.props.typingLines.length
              ? section.props.typingLines
              : [section.props.headline],
          }),
          contentType: 'image/svg+xml',
        });
      }
    }

    if (section.type === 'techStack' && section.props.style === 'icons') {
      section.props.groups.forEach((group, index) => {
        const { icons } = splitTechItems(group.items);
        if (icons.length === 0) return;
        const filename = techStackAssetFilename(section.id, index);
        assets.set(filename, {
          filename,
          content: techStackSvg(icons, config.theme.mode),
          contentType: 'image/svg+xml',
        });
      });
    }

    if (section.type === 'footer' && section.props.showAttribution) {
      assets.set(footerAssetFilename(), {
        filename: footerAssetFilename(),
        content: dividerSvg({
          accent: safeColor(config.theme.accent),
          accentSecondary: safeColor(config.theme.accentSecondary, '#22D3EE'),
        }),
        contentType: 'image/svg+xml',
      });
    }
  }

  return [...assets.values()];
}
