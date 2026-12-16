import { joinBlocks, renderBullets, renderHeading, renderParagraphs } from '../markdown';
import type { SectionDefinition } from '../types';

export const aboutDefinition: SectionDefinition<'about'> = {
  meta: {
    type: 'about',
    name: 'About Me',
    description: 'A bio paragraph with optional highlight bullets.',
    category: 'Content',
    icon: 'User',
  },
  fields: [
    { key: 'heading', label: 'Heading', type: 'text', placeholder: 'About Me' },
    { key: 'bio', label: 'Bio', type: 'textarea' },
    {
      key: 'layout',
      label: 'Layout',
      type: 'select',
      options: [
        { label: 'Paragraph and bullets', value: 'both' },
        { label: 'Paragraph only', value: 'paragraph' },
        { label: 'Bullets only', value: 'bullets' },
      ],
    },
    { key: 'highlights', label: 'Highlights', type: 'stringList' },
    {
      key: 'alignment',
      label: 'Alignment',
      type: 'select',
      options: [
        { label: 'Left', value: 'left' },
        { label: 'Center', value: 'center' },
      ],
    },
  ],
  defaultProps: {
    heading: 'About Me',
    bio: 'I enjoy solving problems that mix product thinking with engineering depth.',
    highlights: [
      'Building developer tools and open-source projects',
      'Interested in TypeScript, Go, and PostgreSQL',
    ],
    layout: 'both',
    alignment: 'left',
  },
  render(props, _ctx) {
    const showBio = props.layout !== 'bullets';
    const showBullets = props.layout !== 'paragraph';
    return joinBlocks([
      renderHeading(2, props.heading, props.alignment),
      showBio ? renderParagraphs(props.bio) : '',
      showBullets && props.highlights.length > 0 && props.alignment === 'left'
        ? renderBullets(props.highlights, 'left')
        : showBullets
          ? renderBullets(props.highlights, 'center')
          : '',
    ]);
  },
};
