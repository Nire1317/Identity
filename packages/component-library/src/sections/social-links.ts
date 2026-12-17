import { resolveSocial, safeUrl, type SocialLinksProps } from '@profileforge/shared';
import {
  centerBlock,
  joinBlocks,
  renderBadgeImage,
  renderHeading,
  renderLink,
  shieldsBadgeUrl,
} from '../markdown';
import type { SectionDefinition } from '../types';

function linkTarget(url: string, platformKey: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (platformKey === 'email' && !trimmed.includes(':')) return `mailto:${trimmed}`;
  return safeUrl(trimmed);
}

export const socialLinksDefinition: SectionDefinition<'socialLinks'> = {
  meta: {
    type: 'socialLinks',
    name: 'Social Links',
    description: 'Linked badges or a tidy list of your profiles.',
    category: 'Connect',
    icon: 'Share2',
  },
  fields: [
    { key: 'heading', label: 'Heading', type: 'text', placeholder: 'Connect' },
    {
      key: 'style',
      label: 'Style',
      type: 'select',
      options: [
        { label: 'Badges', value: 'badges' },
        { label: 'Compact badges', value: 'compact' },
        { label: 'Text list', value: 'list' },
      ],
    },
    {
      key: 'links',
      label: 'Links',
      type: 'objectList',
      itemLabelKey: 'platform',
      addLabel: 'Add link',
      itemFields: [
        {
          key: 'platform',
          label: 'Platform',
          type: 'select',
          options: [
            { label: 'GitHub', value: 'github' },
            { label: 'LinkedIn', value: 'linkedin' },
            { label: 'X', value: 'x' },
            { label: 'Bluesky', value: 'bluesky' },
            { label: 'Mastodon', value: 'mastodon' },
            { label: 'Dev.to', value: 'devto' },
            { label: 'Hashnode', value: 'hashnode' },
            { label: 'Medium', value: 'medium' },
            { label: 'YouTube', value: 'youtube' },
            { label: 'Instagram', value: 'instagram' },
            { label: 'Discord', value: 'discord' },
            { label: 'Reddit', value: 'reddit' },
            { label: 'Stack Overflow', value: 'stackoverflow' },
            { label: 'Twitch', value: 'twitch' },
            { label: 'Website', value: 'website' },
            { label: 'Email', value: 'email' },
          ],
        },
        { key: 'url', label: 'URL', type: 'text', placeholder: 'https://…', emoji: false },
        { key: 'label', label: 'Custom label', type: 'text', help: 'Optional override.' },
      ],
    },
  ],
  defaultProps: {
    heading: 'Connect',
    style: 'badges',
    links: [
      { platform: 'github', url: 'https://github.com/octocat', label: '' },
      { platform: 'linkedin', url: 'https://linkedin.com/in/octocat', label: '' },
    ],
  },
  render(props, _ctx) {
    const links = props.links.filter((link) => link.url.trim());
    if (links.length === 0) return renderHeading(2, props.heading);

    if (props.style === 'list') {
      return joinBlocks([
        renderHeading(2, props.heading),
        links
          .map((link) => {
            const platform = resolveSocial(link.platform);
            const label = link.label.trim() || platform.label;
            return `- ${renderLink(label, linkTarget(link.url, platform.key))}`;
          })
          .join('\n'),
      ]);
    }

    const style = props.style === 'compact' ? 'flat-square' : 'for-the-badge';
    const badges = links
      .map((link) => {
        const platform = resolveSocial(link.platform);
        const label = link.label.trim() || platform.label;
        return renderBadgeImage({
          src: shieldsBadgeUrl({
            label,
            color: platform.color,
            logo: platform.logo,
            style,
          }),
          alt: label,
          href: linkTarget(link.url, platform.key),
          style: 'html',
        });
      })
      .join('\n');

    return joinBlocks([renderHeading(2, props.heading), centerBlock(badges)]);
  },
};
