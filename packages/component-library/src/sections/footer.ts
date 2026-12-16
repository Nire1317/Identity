import { BRAND, escapeHtml, footerAssetFilename } from '@profileforge/shared';
import { joinBlocks } from '../markdown';
import type { SectionDefinition } from '../types';

export const footerDefinition: SectionDefinition<'footer'> = {
  meta: {
    type: 'footer',
    name: 'Footer',
    description: 'A closing line, copyright year, and optional divider.',
    category: 'Content',
    icon: 'Minus',
  },
  fields: [
    { key: 'text', label: 'Text', type: 'text', placeholder: 'Thanks for visiting.' },
    {
      key: 'alignment',
      label: 'Alignment',
      type: 'select',
      options: [
        { label: 'Center', value: 'center' },
        { label: 'Left', value: 'left' },
      ],
    },
    { key: 'showYear', label: 'Show current year', type: 'toggle' },
    {
      key: 'showAttribution',
      label: `Show ${BRAND.name} attribution`,
      type: 'toggle',
      help: `Adds a small generated divider and a link back to ${BRAND.name}.`,
    },
  ],
  defaultProps: {
    text: 'Thanks for visiting my profile.',
    alignment: 'center',
    showYear: true,
    showAttribution: true,
  },
  render(props, ctx) {
    const divider = props.showAttribution
      ? `<p align="center"><img src="${escapeHtml(ctx.assetUrl(footerAssetFilename()))}" alt="" width="420" /></p>`
      : '';

    if (props.alignment === 'left') {
      const inline = [props.text.trim(), props.showYear ? `© ${new Date().getFullYear()}` : '']
        .filter(Boolean)
        .map((part) => escapeHtml(part))
        .join(' · ');
      return joinBlocks([
        divider,
        props.showAttribution
          ? `---\n${inline}\n\nBuilt with [${BRAND.name}](${BRAND.url}).`
          : inline,
      ]);
    }

    const parts = [
      props.text.trim() ? escapeHtml(props.text.trim()) : '',
      props.showYear ? `© ${new Date().getFullYear()}` : '',
    ].filter(Boolean);

    const attribution = props.showAttribution
      ? `<p align="center"><sub>Built with <a href="${escapeHtml(BRAND.url)}">${escapeHtml(BRAND.name)}</a></sub></p>`
      : '';

    return joinBlocks([divider, `<p align="center">${parts.join(' · ')}</p>`, attribution]);
  },
};
