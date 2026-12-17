import {
  deviconUrl,
  escapeHtml,
  resolveTech,
  splitTechItems,
  techStackAssetFilename,
  techStackImageSize,
  type ResolvedTech,
  type TechStackProps,
} from '@profileforge/shared';
import {
  centerBlock,
  joinBlocks,
  renderBadgeImage,
  renderHeading,
  renderBullets,
  shieldsBadgeUrl,
} from '../markdown';
import type { RenderContext } from '../markdown';
import type { SectionDefinition } from '../types';

function renderBadges(techs: ResolvedTech[], style: 'flat-square' | 'for-the-badge'): string {
  return techs
    .map((tech) =>
      renderBadgeImage({
        src: shieldsBadgeUrl({ label: tech.name, color: tech.color, logo: tech.logo, style }),
        alt: tech.name,
        style: 'html',
      }),
    )
    .join('\n');
}

/**
 * Logo icons come from the tech-stack-icons set and are drawn into one generated SVG per group
 * (published next to the README), so the profile never depends on a third-party image service.
 */
function renderIconGroup(techs: string[], groupIndex: number, ctx: RenderContext): string {
  const { icons, others } = splitTechItems(techs);
  const parts: string[] = [];
  if (icons.length > 0) {
    const { width } = techStackImageSize(icons.length);
    const src = ctx.assetUrl(techStackAssetFilename(ctx.sectionId, groupIndex));
    const alt = escapeHtml(icons.map((tech) => tech.name).join(', '));
    parts.push(`<img src="${escapeHtml(src)}" alt="${alt}" title="${alt}" width="${width}" />`);
  }
  // Technologies without a bundled logo fall back to a compact badge so nothing is dropped.
  if (others.length > 0) parts.push(renderBadges(others, 'flat-square'));
  return parts.join('<br/>\n');
}

const LOGO_SIZE = 40;

/**
 * The classic profile row: one transparent 40x40 devicon logo per technology, left aligned,
 * each with the technology's name as alt text and hover title.
 */
function renderLogoRow(techs: string[]): string {
  const resolved = techs.map(resolveTech);
  const logos = resolved
    .filter((tech) => tech.devicon)
    .map((tech) => {
      const name = escapeHtml(tech.name);
      const src = escapeHtml(deviconUrl(tech.devicon!));
      return `<img src="${src}" alt="${name}" title="${name}" width="${LOGO_SIZE}" height="${LOGO_SIZE}"/>`;
    });
  // Technologies devicon does not cover fall back to a compact badge so nothing is dropped.
  const others = resolved.filter((tech) => !tech.devicon);
  const parts = [logos.join('\n')];
  if (others.length > 0) parts.push(renderBadges(others, 'flat-square'));
  return parts.filter(Boolean).join('<br/>\n');
}

function renderGroup(
  group: TechStackProps['groups'][number],
  groupIndex: number,
  style: TechStackProps['style'],
  ctx: RenderContext,
): string {
  const items = group.items.map((item) => item.trim()).filter(Boolean);
  if (items.length === 0) return '';

  if (style === 'list') {
    const label = group.label.trim() ? `**${group.label.replace(/[*_`\[\]<>|~]/g, '\\$&')}**` : '';
    return joinBlocks([label, renderBullets(items)]);
  }

  if (style === 'logos') {
    const label = group.label.trim() ? `<strong>${escapeHtml(group.label)}</strong><br/>\n` : '';
    return `<p align="left">\n${label}${renderLogoRow(items)}\n</p>`;
  }

  const images =
    style === 'icons'
      ? renderIconGroup(items, groupIndex, ctx)
      : renderBadges(items.map(resolveTech), style === 'flat' ? 'flat-square' : 'for-the-badge');

  const label = group.label.trim() ? `<strong>${escapeHtml(group.label)}</strong><br/>` : '';
  return centerBlock(`${label}\n${images}`);
}

export const techStackDefinition: SectionDefinition<'techStack'> = {
  meta: {
    type: 'techStack',
    name: 'Technology Stack',
    description: 'Real logo icons, shields.io badges or a clean list of the tools you use.',
    category: 'Showcase',
    icon: 'Layers',
  },
  fields: [
    { key: 'heading', label: 'Heading', type: 'text', placeholder: '🛠️ Technology Stack' },
    {
      key: 'style',
      label: 'Style',
      type: 'select',
      options: [
        { label: 'Logo row (devicon)', value: 'logos' },
        { label: 'Logo tiles', value: 'icons' },
        { label: 'For-the-badge', value: 'badges' },
        { label: 'Flat square', value: 'flat' },
        { label: 'Text list', value: 'list' },
      ],
    },
    {
      key: 'groups',
      label: 'Groups',
      type: 'objectList',
      itemLabelKey: 'label',
      addLabel: 'Add group',
      itemFields: [
        { key: 'label', label: 'Group label', type: 'text', placeholder: 'Frontend' },
        {
          key: 'items',
          label: 'Technologies',
          type: 'stringList',
          help: 'Known names (React, React Native, Supabase, Docker…) show their real logo.',
          suggest: 'tech',
          emoji: false,
        },
      ],
    },
  ],
  defaultProps: {
    heading: '🛠️ Technology Stack',
    style: 'logos',
    groups: [
      { label: 'Frontend', items: ['TypeScript', 'React', 'Tailwind CSS'] },
      { label: 'Backend', items: ['Node.js', 'Express', 'PostgreSQL'] },
    ],
  },
  render(props, ctx) {
    return joinBlocks([
      renderHeading(2, props.heading),
      ...props.groups.map((group, index) => renderGroup(group, index, props.style, ctx)),
    ]);
  },
};
