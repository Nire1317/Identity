import { escapeHtml, resolveTech, type TechStackProps } from '@profileforge/shared';
import {
  centerBlock,
  joinBlocks,
  renderBadgeImage,
  renderHeading,
  renderBullets,
  shieldsBadgeUrl,
} from '../markdown';
import type { SectionDefinition } from '../types';

function renderGroup(
  group: TechStackProps['groups'][number],
  style: TechStackProps['style'],
): string {
  const items = group.items.map((item) => item.trim()).filter(Boolean);
  if (items.length === 0) return '';

  if (style === 'list') {
    const label = group.label.trim() ? `**${group.label.replace(/[*_`\[\]<>|~]/g, '\\$&')}**` : '';
    return joinBlocks([label, renderBullets(items)]);
  }

  const badgeStyle = style === 'flat' ? 'flat-square' : 'for-the-badge';
  const badges = items
    .map((item) => {
      const tech = resolveTech(item);
      return renderBadgeImage({
        src: shieldsBadgeUrl({
          label: tech.name,
          color: tech.color,
          logo: tech.logo,
          style: badgeStyle,
        }),
        alt: tech.name,
        style: 'html',
      });
    })
    .join('\n');

  const label = group.label.trim() ? `<strong>${escapeHtml(group.label)}</strong><br/>` : '';
  return centerBlock(`${label}\n${badges}`);
}

export const techStackDefinition: SectionDefinition<'techStack'> = {
  meta: {
    type: 'techStack',
    name: 'Technology Stack',
    description: 'Shields.io badges or a clean list of the tools you use.',
    category: 'Showcase',
    icon: 'Layers',
  },
  fields: [
    { key: 'heading', label: 'Heading', type: 'text', placeholder: 'Technology Stack' },
    {
      key: 'style',
      label: 'Style',
      type: 'select',
      options: [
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
        { key: 'items', label: 'Technologies', type: 'stringList' },
      ],
    },
  ],
  defaultProps: {
    heading: 'Technology Stack',
    style: 'badges',
    groups: [
      { label: 'Frontend', items: ['TypeScript', 'React', 'Tailwind CSS'] },
      { label: 'Backend', items: ['Node.js', 'Express', 'PostgreSQL'] },
    ],
  },
  render(props, _ctx) {
    return joinBlocks([
      renderHeading(2, props.heading),
      ...props.groups.map((group) => renderGroup(group, props.style)),
    ]);
  },
};
