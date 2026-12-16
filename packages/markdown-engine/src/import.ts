import { createProjectConfig, createSection } from '@profileforge/component-library';
import {
  normalizeText,
  resolveSocial,
  truncate,
  type ProjectConfig,
  type ProjectItem,
  type Section,
  type SocialLink,
  type TechGroup,
} from '@profileforge/shared';

/** Import is intentionally best-effort: Markdown has no component structure. */
export interface ImportOptions {
  title?: string;
  maxSections?: number;
}

interface Chunk {
  heading: string;
  body: string;
}

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const LINK_RE = /\[([^\]]+)\]\((https?:\/\/[^)\s]+|mailto:[^)\s]+)\)/gi;
const BADGE_RE = /!\[([^\]]+)\]\([^)]*(?:shields\.io|badge)[^)]*\)/gi;
const LIST_ITEM_RE = /^\s*[-*+]\s+(.+)$/gm;
const TABLE_ROW_RE = /^\|(.+)\|\s*$/gm;

function stripInlineMarkdown(value: string): string {
  return value
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/`{1,3}([^`]*)`{1,3}/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/\|/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function classify(heading: string): string {
  const value = heading.toLowerCase();
  if (/about|bio|who|background|intro/.test(value)) return 'about';
  if (/tech|stack|skill|tool|language/.test(value)) return 'techStack';
  if (/stat|github|contribut|activity/.test(value)) return 'githubStats';
  if (/project|work|portfolio|built/.test(value)) return 'featuredProjects';
  if (/contact|reach|email|hire/.test(value)) return 'contact';
  if (/social|connect|elsewhere|follow|link/.test(value)) return 'socialLinks';
  if (/footer|thanks|goodbye/.test(value)) return 'footer';
  return 'intro';
}

function platformForUrl(url: string): string {
  if (url.startsWith('mailto:')) return 'email';
  try {
    const host = new URL(url).hostname.replace(/^www\./, '').toLowerCase();
    const map: Record<string, string> = {
      'github.com': 'github',
      'linkedin.com': 'linkedin',
      'x.com': 'x',
      'twitter.com': 'x',
      'bsky.app': 'bluesky',
      'mastodon.social': 'mastodon',
      'dev.to': 'devto',
      'hashnode.com': 'hashnode',
      'medium.com': 'medium',
      'youtube.com': 'youtube',
      'youtu.be': 'youtube',
      'instagram.com': 'instagram',
      'discord.gg': 'discord',
      'reddit.com': 'reddit',
      'stackoverflow.com': 'stackoverflow',
      'twitch.tv': 'twitch',
    };
    return map[host] ?? 'website';
  } catch {
    return 'website';
  }
}

function extractLinks(body: string): SocialLink[] {
  const links: SocialLink[] = [];
  const seen = new Set<string>();
  for (const match of body.matchAll(LINK_RE)) {
    const url = match[2];
    if (!url || seen.has(url)) continue;
    seen.add(url);
    const platform = resolveSocial(platformForUrl(url));
    links.push({
      platform: platform.key,
      url: truncate(url, 500),
      label: truncate(match[1] ?? '', 60),
    });
    if (links.length >= 8) break;
  }
  return links;
}

function extractTechGroups(body: string): TechGroup[] {
  const badges: string[] = [];
  for (const match of body.matchAll(BADGE_RE)) {
    const name = stripInlineMarkdown(match[1] ?? '').trim();
    if (name && !badges.includes(name)) badges.push(truncate(name, 60));
  }
  if (badges.length > 0) return [{ label: '', items: badges.slice(0, 20) }];

  const listItems: string[] = [];
  for (const match of body.matchAll(LIST_ITEM_RE)) {
    const item = stripInlineMarkdown(match[1] ?? '');
    if (item) listItems.push(truncate(item, 60));
  }
  if (listItems.length > 0) return [{ label: '', items: listItems.slice(0, 20) }];

  const inline = stripInlineMarkdown(body)
    .split(/[,·•|\n]/)
    .map((item) => item.trim())
    .filter((item) => item.length > 1 && item.length < 30);
  return inline.length > 0 ? [{ label: '', items: inline.slice(0, 20) }] : [];
}

function extractProjects(body: string): ProjectItem[] {
  const projects: ProjectItem[] = [];
  const seen = new Set<string>();

  const add = (name: string, url: string, description: string) => {
    if (!name || !url || seen.has(url)) return;
    seen.add(url);
    projects.push({
      name: truncate(stripInlineMarkdown(name), 80),
      description: truncate(stripInlineMarkdown(description), 240),
      url,
      language: '',
      stars: 0,
    });
  };

  for (const match of body.matchAll(LIST_ITEM_RE)) {
    const line = match[1] ?? '';
    const link = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/.exec(line);
    if (link?.[1] && link[2]) {
      add(link[1], link[2], line.replace(link[0], '').replace(/^[\s—–:-]+/, ''));
    }
  }

  const lines = body.split('\n').filter((line) => line.trim().startsWith('|'));
  for (const line of lines) {
    const cells = line
      .split('|')
      .map((cell) => cell.trim())
      .filter(Boolean);
    if (cells.length < 2) continue;
    if (/^:?-{2,}:?$/.test(cells[0] ?? '')) continue;
    const first = cells[0] ?? '';
    const link = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/.exec(first);
    if (link?.[1] && link[2]) add(link[1], link[2], cells[1] ?? '');
  }

  return projects.slice(0, 9);
}

function statsConfig(body: string): {
  username?: string;
  cards: Array<'stats' | 'languages' | 'streak' | 'trophies' | 'activity'>;
} {
  const usernameMatch = /[?&](?:username|user)=([^&)\s]+)/i.exec(body);
  const username = usernameMatch?.[1] ? decodeURIComponent(usernameMatch[1]) : '';
  const cards: Array<'stats' | 'languages' | 'streak' | 'trophies' | 'activity'> = [];
  if (/api\?username|readme-stats\.vercel\.app\/api\?/i.test(body)) cards.push('stats');
  if (/top-langs/i.test(body)) cards.push('languages');
  if (/streak-stats/i.test(body)) cards.push('streak');
  if (/profile-trophy/i.test(body)) cards.push('trophies');
  if (/activity-graph/i.test(body)) cards.push('activity');
  return { username, cards: cards.length > 0 ? cards : ['stats', 'languages'] };
}

export function importMarkdown(markdown: string, options: ImportOptions = {}): ProjectConfig {
  const text = normalizeText(markdown).trim();
  if (!text) return createProjectConfig(options.title ?? 'Imported profile');

  const headlineMatch = /^#\s+(.+)$/m.exec(text);
  const headline = headlineMatch ? stripInlineMarkdown(headlineMatch[1] ?? '') : '';
  const withoutTitle = headlineMatch ? text.replace(headlineMatch[0], '') : text;

  const preambleLines: string[] = [];
  const chunks: Chunk[] = [];
  let current: Chunk | null = null;

  for (const line of withoutTitle.split('\n')) {
    const headingMatch = /^##\s+(.+)$/.exec(line);
    if (headingMatch) {
      current = { heading: stripInlineMarkdown(headingMatch[1] ?? ''), body: '' };
      chunks.push(current);
      continue;
    }
    if (current) current.body += `${line}\n`;
    else preambleLines.push(line);
  }

  const title = truncate(options.title?.trim() || headline || 'Imported profile', 120);
  const sections: Section[] = [
    createSection(
      'hero',
      {
        headline: title,
        subtitle: '',
        tagline: '',
        bannerStyle: 'none',
        alignment: 'left',
      },
      'imported-hero',
    ),
  ];

  const preamble = stripInlineMarkdown(preambleLines.join('\n'));
  if (preamble) {
    sections.push(
      createSection(
        'intro',
        { heading: '', text: truncate(preamble, 3000), alignment: 'left' },
        'imported-intro',
      ),
    );
  }

  const used = new Set<string>();
  for (const chunk of chunks) {
    const kind = classify(chunk.heading);
    const body = stripInlineMarkdown(chunk.body);
    if (!body && kind !== 'githubStats') continue;

    if (kind === 'about' && !used.has('about')) {
      used.add('about');
      sections.push(
        createSection(
          'about',
          {
            heading: truncate(chunk.heading, 120),
            bio: truncate(body, 3000),
            layout: 'paragraph',
            highlights: [],
            alignment: 'left',
          },
          `imported-about`,
        ),
      );
      continue;
    }

    if (kind === 'techStack' && !used.has('techStack')) {
      const groups = extractTechGroups(chunk.body);
      if (groups.length > 0) {
        used.add('techStack');
        sections.push(
          createSection(
            'techStack',
            { heading: truncate(chunk.heading, 120), style: 'badges', groups },
            'imported-tech',
          ),
        );
        continue;
      }
    }

    if (kind === 'githubStats' && !used.has('githubStats')) {
      used.add('githubStats');
      const stats = statsConfig(chunk.body);
      sections.push(
        createSection(
          'githubStats',
          {
            heading: truncate(chunk.heading, 120),
            username: stats.username ?? '',
            cards: stats.cards,
          },
          'imported-stats',
        ),
      );
      continue;
    }

    if (kind === 'featuredProjects' && !used.has('featuredProjects')) {
      const projects = extractProjects(chunk.body);
      if (projects.length > 0) {
        used.add('featuredProjects');
        sections.push(
          createSection(
            'featuredProjects',
            { heading: truncate(chunk.heading, 120), layout: 'list', projects },
            'imported-projects',
          ),
        );
        continue;
      }
    }

    if (kind === 'contact' && !used.has('contact')) {
      used.add('contact');
      const email = EMAIL_RE.exec(chunk.body)?.[0] ?? '';
      sections.push(
        createSection(
          'contact',
          {
            heading: truncate(chunk.heading, 120),
            message: truncate(body.replace(email, '').trim(), 600),
            email,
            alignment: 'left',
          },
          'imported-contact',
        ),
      );
      continue;
    }

    if (kind === 'socialLinks' && !used.has('socialLinks')) {
      const links = extractLinks(chunk.body);
      if (links.length > 0) {
        used.add('socialLinks');
        sections.push(
          createSection(
            'socialLinks',
            { heading: truncate(chunk.heading, 120), style: 'badges', links },
            'imported-social',
          ),
        );
        continue;
      }
    }

    if (kind === 'footer' && !used.has('footer')) {
      used.add('footer');
      sections.push(
        createSection(
          'footer',
          { text: truncate(body || chunk.heading, 200), alignment: 'left', showAttribution: false },
          'imported-footer',
        ),
      );
      continue;
    }

    if (body) {
      sections.push(
        createSection(
          'intro',
          {
            heading: truncate(chunk.heading, 120),
            text: truncate(body, 3000),
            alignment: 'left',
          },
          `imported-intro-${sections.length}`,
        ),
      );
    }
  }

  const limit = Math.min(options.maxSections ?? 30, 30);
  return createProjectConfig(title, {
    sections: sections.slice(0, limit),
  });
}
