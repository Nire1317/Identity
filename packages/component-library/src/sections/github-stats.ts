import { escapeHtml, type GitHubStatsProps } from '@profileforge/shared';
import { centerBlock, joinBlocks, renderHeading } from '../markdown';
import type { SectionDefinition } from '../types';

const USERNAME_PATTERN = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

interface StatCard {
  key: string;
  alt: string;
  url: string;
}

const ACTIVITY_THEMES: Record<GitHubStatsProps['theme'], string> = {
  dark: 'github-dark',
  light: 'github-light',
  radical: 'react-dark',
  tokyonight: 'tokyo-night',
  gruvbox: 'github-dark',
};

function buildCards(props: GitHubStatsProps, username: string): StatCard[] {
  const theme = props.theme;
  const hideBorder = props.hideBorder ? 'true' : 'false';
  const user = encodeURIComponent(username);
  const cards: Record<GitHubStatsProps['cards'][number], StatCard> = {
    stats: {
      key: 'stats',
      alt: `${username} GitHub stats`,
      url: `https://github-readme-stats.vercel.app/api?username=${user}&show_icons=true&hide_border=${hideBorder}&theme=${theme}&count_private=true`,
    },
    languages: {
      key: 'languages',
      alt: `${username} top languages`,
      url: `https://github-readme-stats.vercel.app/api/top-langs/?username=${user}&layout=compact&hide_border=${hideBorder}&theme=${theme}`,
    },
    streak: {
      key: 'streak',
      alt: `${username} contribution streak`,
      url: `https://streak-stats.demolab.com?user=${user}&hide_border=${hideBorder}&theme=${theme}`,
    },
    trophies: {
      key: 'trophies',
      alt: `${username} GitHub trophies`,
      url: `https://github-profile-trophy.vercel.app/?username=${user}&theme=${theme}&no-frame=true&column=6`,
    },
    activity: {
      key: 'activity',
      alt: `${username} contribution activity graph`,
      url: `https://github-readme-activity-graph.vercel.app/graph?username=${user}&theme=${ACTIVITY_THEMES[theme]}&hide_border=${hideBorder}`,
    },
  };
  return props.cards.map((key) => cards[key]);
}

export const githubStatsDefinition: SectionDefinition<'githubStats'> = {
  meta: {
    type: 'githubStats',
    name: 'GitHub Statistics',
    description: 'Stats, languages, streaks, and trophies from free card services.',
    category: 'Showcase',
    icon: 'BarChart3',
  },
  fields: [
    { key: 'heading', label: 'Heading', type: 'text', placeholder: 'GitHub Statistics' },
    {
      key: 'username',
      label: 'GitHub username',
      type: 'text',
      placeholder: 'octocat',
      help: 'Leave empty to use the username of your connected GitHub account.',
      emoji: false,
    },
    {
      key: 'cards',
      label: 'Cards',
      type: 'checkboxGroup',
      options: [
        { label: 'Stats', value: 'stats' },
        { label: 'Languages', value: 'languages' },
        { label: 'Streak', value: 'streak' },
        { label: 'Trophies', value: 'trophies' },
        { label: 'Activity graph', value: 'activity' },
      ],
    },
    {
      key: 'theme',
      label: 'Card theme',
      type: 'select',
      options: [
        { label: 'Tokyo Night', value: 'tokyonight' },
        { label: 'Dark', value: 'dark' },
        { label: 'Light', value: 'light' },
        { label: 'Radical', value: 'radical' },
        { label: 'Gruvbox', value: 'gruvbox' },
      ],
    },
    { key: 'hideBorder', label: 'Hide card borders', type: 'toggle' },
    {
      key: 'layout',
      label: 'Layout',
      type: 'select',
      options: [
        { label: 'Side by side', value: 'row' },
        { label: 'Stacked', value: 'column' },
      ],
    },
  ],
  defaultProps: {
    heading: 'GitHub Statistics',
    username: '',
    cards: ['stats', 'languages', 'streak'],
    theme: 'tokyonight',
    hideBorder: true,
    layout: 'row',
  },
  render(props, ctx) {
    const candidate = props.username.trim() || ctx.username || '';
    const username = USERNAME_PATTERN.test(candidate) ? candidate : '';
    if (!username) {
      return joinBlocks([renderHeading(2, props.heading)]);
    }
    const cards = buildCards(props, username).map(
      (card) => `<img src="${escapeHtml(card.url)}" alt="${escapeHtml(card.alt)}" />`,
    );

    if (props.layout === 'column') {
      return joinBlocks([
        renderHeading(2, props.heading),
        ...cards.map((card) => centerBlock(card)),
      ]);
    }
    return joinBlocks([renderHeading(2, props.heading), centerBlock(cards.join('\n'))]);
  },
};
