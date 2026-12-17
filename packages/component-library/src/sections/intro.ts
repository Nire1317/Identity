import { joinBlocks, renderHeading, renderImage, renderParagraphs } from '../markdown';
import type { SectionDefinition } from '../types';

export const introDefinition: SectionDefinition<'intro'> = {
  meta: {
    type: 'intro',
    name: 'Introduction',
    description: 'A short opening statement with an optional image.',
    category: 'Content',
    icon: 'FileText',
  },
  fields: [
    { key: 'heading', label: 'Heading', type: 'text', placeholder: 'Introduction' },
    { key: 'text', label: 'Text', type: 'textarea', placeholder: 'Who you are, what you do.' },
    {
      key: 'alignment',
      label: 'Alignment',
      type: 'select',
      options: [
        { label: 'Left', value: 'left' },
        { label: 'Center', value: 'center' },
      ],
    },
    { key: 'imageUrl', label: 'Image URL', type: 'text', placeholder: 'https://…', emoji: false },
    { key: 'imageAlt', label: 'Image alt text', type: 'text' },
    {
      key: 'imageWidth',
      label: 'Image width',
      type: 'range',
      min: 120,
      max: 600,
      step: 10,
      help: 'Applied when an image URL is set.',
    },
  ],
  defaultProps: {
    heading: 'Introduction',
    text: 'I am a software engineer focused on building reliable products. This README is my developer identity.',
    alignment: 'left',
    imageUrl: '',
    imageAlt: 'Workspace illustration',
    imageWidth: 260,
  },
  render(props, _ctx) {
    const image = props.imageUrl
      ? renderImage({
          src: props.imageUrl,
          alt: props.imageAlt,
          width: props.imageWidth,
          align: props.alignment,
        })
      : '';
    return joinBlocks([
      renderHeading(2, props.heading, props.alignment),
      renderParagraphs(props.text),
      image,
    ]);
  },
};
