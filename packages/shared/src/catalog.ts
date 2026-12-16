import { slugify } from './text';

/** Curated technology catalog: names map to shields.io colors and simple-icons logos. */
export interface TechEntry {
  name: string;
  aliases: string[];
  color: string;
  logo: string;
}

export const TECH_CATALOG: TechEntry[] = [
  { name: 'TypeScript', aliases: ['ts'], color: '3178C6', logo: 'typescript' },
  { name: 'JavaScript', aliases: ['js'], color: 'F7DF1E', logo: 'javascript' },
  { name: 'React', aliases: ['reactjs'], color: '20232A', logo: 'react' },
  { name: 'Next.js', aliases: ['next', 'nextjs'], color: '000000', logo: 'nextdotjs' },
  { name: 'Vue', aliases: ['vuejs', 'vue.js'], color: '4FC08D', logo: 'vuedotjs' },
  { name: 'Svelte', aliases: ['sveltekit'], color: 'FF3E00', logo: 'svelte' },
  { name: 'Angular', aliases: [], color: 'DD0031', logo: 'angular' },
  { name: 'Node.js', aliases: ['node', 'nodejs'], color: '5FA04E', logo: 'nodedotjs' },
  { name: 'Express', aliases: ['expressjs'], color: '000000', logo: 'express' },
  { name: 'NestJS', aliases: ['nest'], color: 'E0234E', logo: 'nestjs' },
  { name: 'Python', aliases: ['py'], color: '3776AB', logo: 'python' },
  { name: 'Django', aliases: [], color: '092E20', logo: 'django' },
  { name: 'FastAPI', aliases: [], color: '005571', logo: 'fastapi' },
  { name: 'Go', aliases: ['golang'], color: '00ADD8', logo: 'go' },
  { name: 'Rust', aliases: [], color: '000000', logo: 'rust' },
  { name: 'Java', aliases: [], color: 'ED8B00', logo: 'openjdk' },
  { name: 'Kotlin', aliases: [], color: '7F52FF', logo: 'kotlin' },
  { name: 'Swift', aliases: [], color: 'F05138', logo: 'swift' },
  { name: 'PHP', aliases: [], color: '777BB4', logo: 'php' },
  { name: 'Ruby', aliases: [], color: 'CC342D', logo: 'ruby' },
  { name: 'C#', aliases: ['csharp', 'dotnet'], color: '512BD4', logo: 'csharp' },
  { name: 'C++', aliases: ['cpp'], color: '00599C', logo: 'cplusplus' },
  { name: 'PostgreSQL', aliases: ['postgres', 'psql'], color: '4169E1', logo: 'postgresql' },
  { name: 'MySQL', aliases: [], color: '4479A1', logo: 'mysql' },
  { name: 'SQLite', aliases: [], color: '003B57', logo: 'sqlite' },
  { name: 'MongoDB', aliases: ['mongo'], color: '47A248', logo: 'mongodb' },
  { name: 'Redis', aliases: [], color: 'FF4438', logo: 'redis' },
  { name: 'Prisma', aliases: [], color: '2D3748', logo: 'prisma' },
  { name: 'Sequelize', aliases: [], color: '52B0E7', logo: 'sequelize' },
  {
    name: 'Tailwind CSS',
    aliases: ['tailwind', 'tailwindcss'],
    color: '06B6D4',
    logo: 'tailwindcss',
  },
  { name: 'CSS', aliases: ['css3'], color: '663399', logo: 'css3' },
  { name: 'HTML', aliases: ['html5'], color: 'E34F26', logo: 'html5' },
  { name: 'Redux', aliases: [], color: '764ABC', logo: 'redux' },
  { name: 'Vite', aliases: [], color: '646CFF', logo: 'vite' },
  { name: 'Docker', aliases: [], color: '2496ED', logo: 'docker' },
  { name: 'Kubernetes', aliases: ['k8s'], color: '326CE5', logo: 'kubernetes' },
  { name: 'AWS', aliases: ['amazonaws'], color: '232F3E', logo: 'amazonwebservices' },
  { name: 'Vercel', aliases: [], color: '000000', logo: 'vercel' },
  { name: 'Cloudflare', aliases: [], color: 'F38020', logo: 'cloudflare' },
  { name: 'GitHub Actions', aliases: ['gha'], color: '2088FF', logo: 'githubactions' },
  { name: 'Git', aliases: [], color: 'F05032', logo: 'git' },
  { name: 'Linux', aliases: [], color: 'FCC624', logo: 'linux' },
  { name: 'GraphQL', aliases: [], color: 'E10098', logo: 'graphql' },
  { name: 'Figma', aliases: [], color: 'F24E1E', logo: 'figma' },
  { name: 'Jest', aliases: [], color: 'C21325', logo: 'jest' },
  { name: 'Vitest', aliases: [], color: '6E9F18', logo: 'vitest' },
  { name: 'Playwright', aliases: [], color: '2EAD33', logo: 'playwright' },
  { name: 'Supabase', aliases: [], color: '3FCF8E', logo: 'supabase' },
  { name: 'Firebase', aliases: [], color: 'FFCA28', logo: 'firebase' },
];

export interface ResolvedTech {
  name: string;
  color: string;
  logo: string;
  known: boolean;
}

const TECH_INDEX = new Map<string, TechEntry>();
for (const entry of TECH_CATALOG) {
  TECH_INDEX.set(entry.name.toLowerCase(), entry);
  for (const alias of entry.aliases) TECH_INDEX.set(alias.toLowerCase(), entry);
}

export function resolveTech(name: string): ResolvedTech {
  const trimmed = name.trim();
  const entry = TECH_INDEX.get(trimmed.toLowerCase());
  if (entry) return { name: entry.name, color: entry.color, logo: entry.logo, known: true };
  const slug = slugify(trimmed).replace(/-/g, '');
  return {
    name: trimmed || 'Unknown',
    color: '64748B',
    logo: slug,
    known: false,
  };
}

export interface SocialPlatform {
  key: string;
  label: string;
  color: string;
  logo: string;
  placeholder: string;
}

export const SOCIAL_PLATFORMS: SocialPlatform[] = [
  {
    key: 'github',
    label: 'GitHub',
    color: '181717',
    logo: 'github',
    placeholder: 'https://github.com/your-handle',
  },
  {
    key: 'linkedin',
    label: 'LinkedIn',
    color: '0A66C2',
    logo: 'linkedin',
    placeholder: 'https://linkedin.com/in/your-handle',
  },
  { key: 'x', label: 'X', color: '000000', logo: 'x', placeholder: 'https://x.com/your-handle' },
  {
    key: 'bluesky',
    label: 'Bluesky',
    color: '0285FF',
    logo: 'bluesky',
    placeholder: 'https://bsky.app/profile/you',
  },
  {
    key: 'mastodon',
    label: 'Mastodon',
    color: '6364FF',
    logo: 'mastodon',
    placeholder: 'https://mastodon.social/@you',
  },
  {
    key: 'devto',
    label: 'Dev.to',
    color: '0A0A0A',
    logo: 'devdotto',
    placeholder: 'https://dev.to/your-handle',
  },
  {
    key: 'hashnode',
    label: 'Hashnode',
    color: '2962FF',
    logo: 'hashnode',
    placeholder: 'https://hashnode.com/@you',
  },
  {
    key: 'medium',
    label: 'Medium',
    color: '000000',
    logo: 'medium',
    placeholder: 'https://medium.com/@you',
  },
  {
    key: 'youtube',
    label: 'YouTube',
    color: 'FF0000',
    logo: 'youtube',
    placeholder: 'https://youtube.com/@you',
  },
  {
    key: 'instagram',
    label: 'Instagram',
    color: 'E4405F',
    logo: 'instagram',
    placeholder: 'https://instagram.com/you',
  },
  {
    key: 'discord',
    label: 'Discord',
    color: '5865F2',
    logo: 'discord',
    placeholder: 'https://discord.gg/invite',
  },
  {
    key: 'reddit',
    label: 'Reddit',
    color: 'FF4500',
    logo: 'reddit',
    placeholder: 'https://reddit.com/user/you',
  },
  {
    key: 'stackoverflow',
    label: 'Stack Overflow',
    color: 'F58025',
    logo: 'stackoverflow',
    placeholder: 'https://stackoverflow.com/users/12345/you',
  },
  {
    key: 'twitch',
    label: 'Twitch',
    color: '9146FF',
    logo: 'twitch',
    placeholder: 'https://twitch.tv/you',
  },
  {
    key: 'website',
    label: 'Website',
    color: '4F46E5',
    logo: '',
    placeholder: 'https://your-site.dev',
  },
  {
    key: 'email',
    label: 'Email',
    color: 'EA4335',
    logo: 'gmail',
    placeholder: 'mailto:you@example.com',
  },
];

const SOCIAL_INDEX = new Map(SOCIAL_PLATFORMS.map((platform) => [platform.key, platform]));

export function resolveSocial(platform: string): SocialPlatform {
  const key = platform.trim().toLowerCase().replace(/\s+/g, '');
  const known = SOCIAL_INDEX.get(key);
  if (known) return known;
  const label = platform.trim() || 'Link';
  return {
    key: slugify(label) || 'link',
    label,
    color: '4F46E5',
    logo: slugify(label).replace(/-/g, ''),
    placeholder: 'https://example.com',
  };
}
