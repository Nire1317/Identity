import { DEVICON_PATHS } from './devicon';
import { slugify } from './text';

/**
 * Curated technology catalog. `color` and `logo` drive shields.io badges (simple-icons slugs);
 * `icon` is the tech-stack-icons id used by the "Logo icons" style (real, full-colour logos).
 * Only icons bundled by `npm run icons -w @profileforge/asset-generator` can be used: a test
 * fails when an `icon` here has no SVG in the generated set.
 */
export interface TechEntry {
  name: string;
  aliases: string[];
  color: string;
  logo: string;
  icon?: string;
}

function tech(
  name: string,
  color: string,
  logo: string,
  icon?: string,
  aliases: string[] = [],
): TechEntry {
  return { name, aliases, color, logo, icon };
}

export const TECH_CATALOG: TechEntry[] = [
  // Languages
  tech('TypeScript', '3178C6', 'typescript', 'typescript', ['ts']),
  tech('JavaScript', 'F7DF1E', 'javascript', 'js', ['js']),
  tech('Python', '3776AB', 'python', 'python', ['py']),
  tech('Go', '00ADD8', 'go', 'go', ['golang']),
  tech('Rust', '000000', 'rust', 'rust'),
  tech('Java', 'ED8B00', 'openjdk', 'java'),
  tech('Kotlin', '7F52FF', 'kotlin', 'kotlin'),
  tech('Swift', 'F05138', 'swift', 'swift'),
  tech('Dart', '0175C2', 'dart', 'dart'),
  tech('PHP', '777BB4', 'php', 'php'),
  tech('Ruby', 'CC342D', 'ruby', 'ruby'),
  tech('C', 'A8B9CC', 'c', undefined),
  tech('C#', '512BD4', 'csharp', 'csharp', ['csharp']),
  tech('C++', '00599C', 'cplusplus', undefined, ['cpp']),
  tech('Scala', 'DC322F', 'scala', 'scala'),
  tech('Elixir', '4B275F', 'elixir', 'elixir'),
  tech('Haskell', '5D4F85', 'haskell', 'haskell'),
  tech('Lua', '2C2D72', 'lua', 'lua'),
  tech('Zig', 'F7A41D', 'zig', 'zig'),
  tech('R', '276DC3', 'r', 'r'),
  tech('Solidity', '363636', 'solidity', 'solidity'),
  tech('Bash', '4EAA25', 'gnubash', 'bash', ['shell', 'sh']),
  tech('PowerShell', '5391FE', '', 'powershell'),
  tech('HTML', 'E34F26', 'html5', 'html5', ['html5']),
  tech('CSS', '663399', 'css3', 'css3', ['css3']),
  tech('Sass', 'CC6699', 'sass', 'sass', ['scss']),
  tech('Markdown', '000000', 'markdown', 'markdown', ['md']),

  // Frontend & mobile
  tech('React', '20232A', 'react', 'react', ['reactjs', 'react.js']),
  tech('React Native', '20232A', 'react', 'reactnative', ['reactnative', 'rn']),
  tech('Expo', '000020', 'expo', 'expo'),
  tech('Next.js', '000000', 'nextdotjs', 'nextjs', ['next', 'nextjs']),
  tech('Remix', '000000', 'remix', 'remix'),
  tech('Vue', '4FC08D', 'vuedotjs', 'vuejs', ['vuejs', 'vue.js']),
  tech('Nuxt', '00DC82', 'nuxt', 'nuxtjs', ['nuxtjs', 'nuxt.js']),
  tech('Svelte', 'FF3E00', 'svelte', 'sveltejs', ['sveltekit']),
  tech('Angular', 'DD0031', 'angular', 'angular'),
  tech('Solid', '2C4F7C', 'solid', 'solidjs', ['solidjs']),
  tech('Astro', 'BC52EE', 'astro', 'astro'),
  tech('jQuery', '0769AD', 'jquery', 'jquery'),
  tech('Redux', '764ABC', 'redux', 'redux'),
  tech('Tailwind CSS', '06B6D4', 'tailwindcss', 'tailwindcss', ['tailwind', 'tailwindcss']),
  tech('Bootstrap', '7952B3', 'bootstrap', 'bootstrap5'),
  tech('Material UI', '007FFF', 'mui', 'materialui', ['mui', 'materialui']),
  tech('Three.js', '000000', 'threedotjs', 'threejs', ['threejs']),
  tech('shadcn/ui', '000000', 'shadcnui', 'shadcnui', ['shadcn']),
  tech('Chakra UI', '319795', 'chakraui', 'chakraui', ['chakra']),
  tech('styled-components', 'DB7093', 'styledcomponents', 'styledcomponents', ['styled components']),
  tech('TanStack Query', 'FF4154', 'reactquery', 'reactquery', ['react query', 'reactquery']),
  tech('GSAP', '88CE02', 'greensock', 'gsap'),
  tech('Flutter', '02569B', 'flutter', 'flutter'),
  tech('Android', '3DDC84', 'android', 'android'),
  tech('Ionic', '3880FF', 'ionic', 'ionic'),
  tech('Capacitor', '119EFF', 'capacitor', 'capacitor'),
  tech('Xcode', '147EFB', 'xcode', 'xcode'),
  tech('Electron', '47848F', 'electron', 'electron'),
  tech('Tauri', '24C8D8', 'tauri', 'tauri'),
  tech('Vite', '646CFF', 'vite', 'vitejs'),
  tech('Webpack', '8DD6F9', 'webpack', 'webpack'),
  tech('Storybook', 'FF4785', 'storybook', 'storybook'),
  tech('Figma', 'F24E1E', 'figma', 'figma'),
  tech('Framer', '0055FF', 'framer', 'framer'),
  tech('Photoshop', '31A8FF', 'adobephotoshop', 'photoshop', ['adobe photoshop']),
  tech('Illustrator', 'FF9A00', 'adobeillustrator', 'adobeillustrator', ['adobe illustrator']),

  // Backend & frameworks
  tech('Node.js', '5FA04E', 'nodedotjs', 'nodejs', ['node', 'nodejs']),
  tech('Bun', '000000', 'bun', 'bunjs'),
  tech('Deno', '000000', 'deno', 'deno'),
  tech('Express', '000000', 'express', 'expressjs', ['expressjs']),
  tech('NestJS', 'E0234E', 'nestjs', 'nestjs', ['nest']),
  tech('Django', '092E20', 'django', 'django'),
  tech('Flask', '000000', 'flask', 'flask'),
  tech('FastAPI', '005571', 'fastapi', 'fastapi'),
  tech('Laravel', 'FF2D20', 'laravel', 'laravel'),
  tech('Ruby on Rails', 'D30001', 'rubyonrails', 'rails', ['rails']),
  tech('Spring', '6DB33F', 'spring', 'spring', ['spring boot', 'springboot']),
  tech('.NET', '512BD4', 'dotnet', 'net', ['dotnet']),
  tech('GraphQL', 'E10098', 'graphql', 'graphql'),
  tech('Apollo', '311C87', 'apollographql', 'apollographql', ['apollo graphql']),
  tech('Stripe', '635BFF', 'stripe', 'stripe'),
  tech('Clerk', '6C47FF', 'clerk', 'clerk'),

  // Data
  tech('PostgreSQL', '4169E1', 'postgresql', 'postgresql', ['postgres', 'psql']),
  tech('MySQL', '4479A1', 'mysql', 'mysql'),
  tech('SQLite', '003B57', 'sqlite', 'sqlite'),
  tech('MongoDB', '47A248', 'mongodb', 'mongodb', ['mongo']),
  tech('Redis', 'FF4438', 'redis', 'redis'),
  tech('Supabase', '3FCF8E', 'supabase', 'supabase'),
  tech('Firebase', 'FFCA28', 'firebase', 'firebase'),
  tech('Appwrite', 'FD366E', 'appwrite', 'appwrite'),
  tech('PlanetScale', '000000', 'planetscale', 'planetscale'),
  tech('DynamoDB', '4053D6', 'amazondynamodb', 'dynamodb'),
  tech('Cassandra', '1287B1', 'apachecassandra', 'cassandradb'),
  tech('Elasticsearch', '005571', 'elasticsearch', 'elastic'),
  tech('Kafka', '231F20', 'apachekafka', 'apache-kafka', ['apache kafka']),
  tech('RabbitMQ', 'FF6600', 'rabbitmq', 'rabbitmq'),
  tech('Prisma', '2D3748', 'prisma', 'prisma'),
  tech('Drizzle', 'C5F74F', 'drizzle', 'drizzle', ['drizzle orm']),
  tech('Sequelize', '52B0E7', 'sequelize', 'sequelize'),
  tech('Mongoose', '880000', 'mongoose', 'mongoose'),

  // AI & data science
  tech('TensorFlow', 'FF6F00', 'tensorflow', 'tensorflow'),
  tech('PyTorch', 'EE4C2C', 'pytorch', 'pytorch'),
  tech('scikit-learn', 'F7931E', 'scikitlearn', 'scikitlearn', ['sklearn']),
  tech('OpenCV', '5C3EE8', 'opencv', 'opencv'),
  tech('OpenAI', '412991', 'openai', 'openai', ['chatgpt']),
  tech('Claude', 'D97757', 'claude', 'claude'),
  tech('Hugging Face', 'FFD21E', 'huggingface', 'huggingface', ['huggingface']),
  tech('LangChain', '1C3C3C', 'langchain', 'langchain'),
  tech('Ollama', '000000', 'ollama', 'ollama'),

  // Cloud & DevOps
  tech('Docker', '2496ED', 'docker', 'docker'),
  tech('Kubernetes', '326CE5', 'kubernetes', 'kubernetes', ['k8s']),
  tech('AWS', '232F3E', 'amazonwebservices', 'aws', ['amazonaws']),
  tech('Google Cloud', '4285F4', 'googlecloud', 'gcloud', ['gcp']),
  tech('Azure', '0078D4', '', 'azure'),
  tech('Vercel', '000000', 'vercel', 'vercel'),
  tech('Netlify', '00C7B7', 'netlify', 'netlify'),
  tech('Heroku', '430098', 'heroku', 'heroku'),
  tech('Render', '000000', 'render', 'render'),
  tech('Railway', '0B0D0E', 'railway', 'railway'),
  tech('DigitalOcean', '0080FF', 'digitalocean', 'digitalocean'),
  tech('Cloudflare', 'F38020', 'cloudflare', 'cloudflare'),
  tech('Nginx', '009639', 'nginx', 'nginx'),
  tech('Terraform', '844FBA', 'terraform', 'terraform'),
  tech('Jenkins', 'D24939', 'jenkins', undefined),
  tech('GitHub Actions', '2088FF', 'githubactions', 'github-actions', ['gha']),
  tech('Git', 'F05032', 'git', 'git'),
  tech('GitHub', '181717', 'github', 'github'),
  tech('GitLab', 'FC6D26', 'gitlab', 'gitlab'),
  tech('Linux', 'FCC624', 'linux', undefined),
  tech('Ubuntu', 'E95420', 'ubuntu', 'ubuntu'),

  // Testing & tooling
  tech('Jest', 'C21325', 'jest', 'jest'),
  tech('Vitest', '6E9F18', 'vitest', 'vitest'),
  tech('Cypress', '69D3A7', 'cypress', 'cypress'),
  tech('Selenium', '43B02A', 'selenium', 'selenium'),
  tech('Playwright', '2EAD33', 'playwright', 'playwright'),
  tech('Postman', 'FF6C37', 'postman', 'postman'),
  tech('VS Code', '007ACC', '', 'vscode', ['vscode', 'visual studio code']),
  tech('npm', 'CB3837', 'npm', 'npm'),
  tech('Yarn', '2C8EBF', 'yarn', 'yarn'),
  tech('pnpm', 'F69220', 'pnpm', 'pnpm'),
  tech('Notion', '000000', 'notion', 'notion'),
  tech('Jira', '0052CC', 'jira', 'jira'),
  tech('Slack', '4A154B', 'slack', 'slack'),
  tech('WordPress', '21759B', 'wordpress', 'wordpress'),

  // Games & hardware
  tech('Unity', '000000', 'unity', 'unity'),
  tech('Godot', '478CBF', 'godotengine', undefined),
  tech('Arduino', '00878F', 'arduino', undefined),
  tech('Raspberry Pi', 'A22846', 'raspberrypi', 'raspberrypi', ['raspberrypi']),
];

export interface ResolvedTech {
  name: string;
  color: string;
  logo: string;
  /** tech-stack-icons id, when the technology has a real logo icon. */
  icon: string | null;
  /** devicon path (see DEVICON_PATHS), when the technology is in the devicon set. */
  devicon: string | null;
  known: boolean;
}

/**
 * Splits a group's entries into technologies drawn as logo tiles and the rest (shown as badges).
 * The renderer and the asset generator both use this, so the image and its markup always agree.
 */
export function splitTechItems(items: string[]): { icons: ResolvedTech[]; others: ResolvedTech[] } {
  const icons: ResolvedTech[] = [];
  const others: ResolvedTech[] = [];
  for (const item of items) {
    if (!item.trim()) continue;
    const tech = resolveTech(item);
    (tech.icon ? icons : others).push(tech);
  }
  return { icons, others };
}

const TECH_INDEX = new Map<string, TechEntry>();
for (const entry of TECH_CATALOG) {
  TECH_INDEX.set(entry.name.toLowerCase(), entry);
  for (const alias of entry.aliases) TECH_INDEX.set(alias.toLowerCase(), entry);
}

export function resolveTech(name: string): ResolvedTech {
  const trimmed = name.trim();
  const entry = TECH_INDEX.get(trimmed.toLowerCase());
  if (entry) {
    return {
      name: entry.name,
      color: entry.color,
      logo: entry.logo,
      icon: entry.icon ?? null,
      devicon: DEVICON_PATHS[entry.name] ?? null,
      known: true,
    };
  }
  const slug = slugify(trimmed).replace(/-/g, '');
  return {
    name: trimmed || 'Unknown',
    color: '64748B',
    logo: slug,
    icon: null,
    devicon: null,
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
