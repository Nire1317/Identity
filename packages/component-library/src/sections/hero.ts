import { escapeHtml, heroAssetFilename, typingAssetFilename } from '@profileforge/shared';
import { joinBlocks, renderHeading, renderImage } from '../markdown';
import type { SectionDefinition } from '../types';

export const heroDefinition: SectionDefinition<'hero'> = {
  meta: {
    type: 'hero',
    name: 'Hero Banner',
    description: 'A generated SVG banner or animated typing intro with your headline.',
    category: 'Header',
    icon: 'Sparkles',
  },
  fields: [
    { key: 'headline', label: 'Headline', type: 'text', placeholder: 'Hi, I am Ada' },
    {
      key: 'subtitle',
      label: 'Subtitle',
      type: 'text',
      placeholder: 'I build thoughtful tools for the web.',
    },
    { key: 'tagline', label: 'Tagline', type: 'text', placeholder: 'Always shipping.' },
    {
      key: 'bannerStyle',
      label: 'Banner style',
      type: 'select',
      options: [
        { label: 'Gradient SVG banner', value: 'gradient' },
        { label: 'Animated typing SVG', value: 'typing' },
        { label: 'Plain Markdown heading', value: 'none' },
      ],
      help: 'Generated SVGs are committed next to your README when you publish.',
    },
    {
      key: 'alignment',
      label: 'Alignment',
      type: 'select',
      options: [
        { label: 'Center', value: 'center' },
        { label: 'Left', value: 'left' },
      ],
    },
    {
      key: 'typingLines',
      label: 'Typing lines',
      type: 'stringList',
      help: 'Only used by the animated typing banner.',
    },
  ],
  defaultProps: {
    headline: 'Hi, I am a developer',
    subtitle: 'I build thoughtful tools for the web.',
    tagline: 'Always shipping. Always learning.',
    alignment: 'center',
    bannerStyle: 'gradient',
    typingLines: ['Full-stack developer', 'Open source contributor'],
  },
  render(props, ctx) {
    const banner =
      props.bannerStyle === 'gradient'
        ? renderImage({
            src: ctx.assetUrl(heroAssetFilename(ctx.sectionId)),
            alt: props.headline,
            align: props.alignment,
            asset: true,
          })
        : props.bannerStyle === 'typing'
          ? renderImage({
              src: ctx.assetUrl(typingAssetFilename(ctx.sectionId)),
              alt: props.headline,
              align: props.alignment,
              asset: true,
            })
          : renderHeading(1, props.headline, props.alignment);

    const subtitle =
      props.bannerStyle === 'typing' && props.subtitle.trim()
        ? `<p align="${props.alignment}"><strong>${escapeHtml(props.subtitle)}</strong></p>`
        : '';

    const tagline = props.tagline.trim()
      ? `<p align="${props.alignment}"><em>${escapeHtml(props.tagline)}</em></p>`
      : '';

    return joinBlocks([banner, subtitle, tagline]);
  },
};
