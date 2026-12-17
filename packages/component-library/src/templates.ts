import {
  defaultTheme,
  LIGHT_THEME,
  projectConfigSchema,
  type ProjectConfig,
  type Section,
  type SocialLink,
  type Theme,
} from '@profileforge/shared';
import { createSection } from './registry';

export interface TemplateDefinition {
  slug: string;
  name: string;
  description: string;
  category: string;
  tags: string[];
  accent: string;
  config: ProjectConfig;
}

function config(title: string, theme: Partial<Theme>, sections: Section[]): ProjectConfig {
  return projectConfigSchema.parse({
    schemaVersion: 1,
    title,
    theme: { ...defaultTheme, ...theme },
    sections,
  });
}

/** Sample profile links. Every template points at octocat so nothing looks like a real person. */
function links(...platforms: Array<SocialLink['platform']>): SocialLink[] {
  const urls: Record<string, string> = {
    github: 'https://github.com/octocat',
    linkedin: 'https://linkedin.com/in/octocat',
    x: 'https://x.com/octocat',
    bluesky: 'https://bsky.app/profile/octocat.bsky.social',
    mastodon: 'https://mastodon.social/@octocat',
    devto: 'https://dev.to/octocat',
    hashnode: 'https://octocat.hashnode.dev',
    medium: 'https://medium.com/@octocat',
    youtube: 'https://youtube.com/@octocat',
    website: 'https://octocat.dev',
    email: 'hello@example.com',
  };
  return platforms.map((platform) => ({ platform, url: urls[platform] ?? '', label: '' }));
}

/*
 * GitHub statistics sections leave `username` empty on purpose: the engine fills in the
 * signed-in user's login, so a template never publishes someone else's numbers.
 */

export const officialTemplates: TemplateDefinition[] = [
  {
    slug: 'minimal-developer',
    name: 'Minimal Developer',
    description: 'A quiet, text-first profile for developers who let the work speak.',
    category: 'Minimal',
    tags: ['minimal', 'light', 'text'],
    accent: '#334155',
    config: config(
      'Minimal Developer',
      { ...LIGHT_THEME, accent: '#334155', accentSecondary: '#94A3B8' },
      [
        createSection(
          'hero',
          {
            headline: '👋 Hi, I’m a software engineer.',
            subtitle: '',
            tagline: '',
            alignment: 'left',
            bannerStyle: 'none',
          },
          'hero',
        ),
        createSection(
          'about',
          {
            heading: '🌱 About',
            bio: 'I work across the stack with a bias toward simple systems and clear interfaces. Most of my time goes into developer tooling, web performance, and open source.',
            layout: 'both',
            alignment: 'left',
            highlights: [
              '🔭 Now: building developer tools',
              '📚 Learning: Rust and database internals',
              '🤝 Open to: collaboration on open-source tooling',
            ],
          },
          'about',
        ),
        createSection(
          'featuredProjects',
          {
            heading: '📌 Selected work',
            layout: 'list',
            projects: [
              {
                name: 'your-best-project',
                description: 'One line on what it does and who it helps.',
                url: 'https://github.com/octocat/your-best-project',
                language: 'TypeScript',
                stars: 0,
              },
              {
                name: 'a-small-library',
                description: 'A focused utility you maintain and other people use.',
                url: 'https://github.com/octocat/a-small-library',
                language: 'Go',
                stars: 0,
              },
            ],
          },
          'projects',
        ),
        createSection(
          'techStack',
          {
            heading: '🧰 Tools',
            style: 'logos',
            groups: [
              { label: '', items: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'Docker'] },
            ],
          },
          'tech',
        ),
        createSection(
          'socialLinks',
          { heading: '🌐 Elsewhere', style: 'list', links: links('website', 'github', 'linkedin') },
          'social',
        ),
        createSection(
          'footer',
          { text: '👋 Say hello anytime.', showAttribution: false, alignment: 'left' },
          'footer',
        ),
      ],
    ),
  },
  {
    slug: 'professional-portfolio',
    name: 'Professional Portfolio',
    description: 'A polished, badge-driven profile built for hiring managers and clients.',
    category: 'Portfolio',
    tags: ['portfolio', 'light', 'badges'],
    accent: '#4F46E5',
    config: config(
      'Professional Portfolio',
      { ...LIGHT_THEME, accent: '#4F46E5', accentSecondary: '#0EA5E9' },
      [
        createSection(
          'hero',
          {
            headline: 'Alex Rivera',
            subtitle: 'Senior full-stack engineer building products people rely on.',
            tagline: '💼 TypeScript · React · Node.js · PostgreSQL',
            bannerStyle: 'gradient',
            alignment: 'center',
          },
          'hero',
        ),
        createSection(
          'about',
          {
            heading: '🚀 About Me',
            bio: 'I design and ship full-stack products end to end: discovery, architecture, implementation, and the operational details that make software trustworthy. I care about accessibility, observability, and code the next engineer can reason about.',
            layout: 'both',
            highlights: [
              '💼 8+ years building web platforms and internal tools',
              '🔁 Led migrations to TypeScript and modern CI pipelines',
              '🧑‍🏫 Mentor engineers and write practical technical documentation',
            ],
          },
          'about',
        ),
        createSection(
          'techStack',
          {
            heading: '🛠️ Technology Stack',
            style: 'logos',
            groups: [
              { label: 'Frontend', items: ['TypeScript', 'React', 'Next.js', 'Tailwind CSS'] },
              { label: 'Backend', items: ['Node.js', 'Express', 'PostgreSQL', 'Redis'] },
              { label: 'Platform', items: ['Docker', 'GitHub Actions', 'AWS'] },
            ],
          },
          'tech',
        ),
        createSection(
          'featuredProjects',
          {
            heading: '📂 Featured Projects',
            layout: 'table',
            projects: [
              {
                name: 'your-product',
                description: 'A product you designed and shipped end to end.',
                url: 'https://github.com/octocat/your-product',
                language: 'TypeScript',
                stars: 0,
              },
              {
                name: 'your-library',
                description: 'An open-source library with real users.',
                url: 'https://github.com/octocat/your-library',
                language: 'TypeScript',
                stars: 0,
              },
              {
                name: 'your-case-study',
                description: 'A write-up of a hard problem and how you solved it.',
                url: 'https://github.com/octocat/your-case-study',
                language: 'Markdown',
                stars: 0,
              },
            ],
          },
          'projects',
        ),
        createSection(
          'githubStats',
          {
            heading: '📊 On GitHub',
            username: '',
            cards: ['stats', 'languages'],
            theme: 'light',
            layout: 'row',
          },
          'stats',
        ),
        createSection(
          'contact',
          {
            heading: '📫 Work With Me',
            message:
              'I’m open to senior engineering roles and focused consulting engagements. The fastest way to reach me is email.',
            email: 'hello@example.com',
            alignment: 'center',
          },
          'contact',
        ),
        createSection(
          'socialLinks',
          {
            heading: '🌐 Find Me Online',
            style: 'badges',
            links: links('linkedin', 'github', 'website'),
          },
          'social',
        ),
        createSection('footer', { text: '🙏 Thanks for stopping by.' }, 'footer'),
      ],
    ),
  },
  {
    slug: 'dark-developer',
    name: 'Dark Developer',
    description: 'Terminal energy: animated typing banner, stacked stats, and compact links.',
    category: 'Dark',
    tags: ['dark', 'terminal', 'animated'],
    accent: '#22D3EE',
    config: config(
      'Dark Developer',
      {
        mode: 'dark',
        accent: '#22D3EE',
        accentSecondary: '#818CF8',
        background: '#0B1120',
        surface: '#111827',
        text: '#E2E8F0',
        muted: '#94A3B8',
        font: 'mono',
      },
      [
        createSection(
          'hero',
          {
            headline: 'Building in the dark, shipping in the light.',
            subtitle: 'Backend-leaning engineer. Terminal enthusiast.',
            tagline: '',
            bannerStyle: 'typing',
            typingLines: ['$ whoami', 'backend engineer', 'open source maintainer', '$ exit 0'],
            alignment: 'center',
          },
          'hero',
        ),
        createSection(
          'about',
          {
            heading: '💻 whoami',
            bio: 'I build systems that stay up, APIs that stay understandable, and tooling that removes friction. I like boring technology used well.',
            layout: 'both',
            highlights: [
              '🛰️ Distributed systems and observability',
              '⚙️ Go, TypeScript, PostgreSQL',
              '✍️ Writing about production lessons',
            ],
          },
          'about',
        ),
        createSection(
          'techStack',
          {
            heading: '🧰 stack',
            style: 'logos',
            groups: [
              { label: '', items: ['Go', 'TypeScript', 'PostgreSQL', 'Redis', 'Docker', 'Ubuntu'] },
            ],
          },
          'tech',
        ),
        createSection(
          'featuredProjects',
          {
            heading: '📦 projects',
            layout: 'list',
            projects: [
              {
                name: 'service-template',
                description: 'Production-ready Go service template with tracing and health checks.',
                url: 'https://github.com/octocat/service-template',
                language: 'Go',
                stars: 0,
              },
              {
                name: 'dotfiles',
                description: 'Terminal, editor, and shell configuration.',
                url: 'https://github.com/octocat/dotfiles',
                language: 'Shell',
                stars: 0,
              },
            ],
          },
          'projects',
        ),
        createSection(
          'githubStats',
          {
            heading: '📈 github',
            username: '',
            cards: ['stats', 'streak', 'languages'],
            theme: 'tokyonight',
            layout: 'column',
          },
          'stats',
        ),
        createSection(
          'socialLinks',
          { heading: '🔗 connect', style: 'compact', links: links('github', 'mastodon', 'website') },
          'social',
        ),
        createSection('footer', { text: '⚡ EOF', showYear: false, showAttribution: true }, 'footer'),
      ],
    ),
  },
  {
    slug: 'modern-tech',
    name: 'Modern Tech',
    description: 'A bold gradient banner, card-based projects, and crisp badge rows.',
    category: 'Modern',
    tags: ['modern', 'gradient', 'cards'],
    accent: '#8B5CF6',
    config: config(
      'Modern Tech',
      {
        mode: 'dark',
        accent: '#8B5CF6',
        accentSecondary: '#22D3EE',
        background: '#0F172A',
        surface: '#1E293B',
        text: '#F1F5F9',
        muted: '#94A3B8',
      },
      [
        createSection(
          'hero',
          {
            headline: 'Ship better software, faster.',
            subtitle: 'Full-stack engineer focused on developer experience.',
            tagline: 'Design-minded engineering for products that scale.',
            bannerStyle: 'gradient',
            alignment: 'center',
          },
          'hero',
        ),
        createSection(
          'intro',
          {
            heading: '✨ What I Do',
            text: 'I turn ambiguous product ideas into shipped features: architecture, frontend systems, APIs, and the automation that keeps them healthy.',
            alignment: 'center',
          },
          'intro',
        ),
        createSection(
          'featuredProjects',
          {
            heading: '🧩 Featured Work',
            layout: 'cards',
            projects: [
              {
                name: 'design-system',
                description: 'Accessible component library with tokens and documentation.',
                url: 'https://github.com/octocat/design-system',
                language: 'TypeScript',
                stars: 0,
              },
              {
                name: 'edge-analytics',
                description: 'Privacy-first analytics running at the edge.',
                url: 'https://github.com/octocat/edge-analytics',
                language: 'Go',
                stars: 0,
              },
              {
                name: 'cli-kit',
                description: 'Batteries-included toolkit for building delightful CLIs.',
                url: 'https://github.com/octocat/cli-kit',
                language: 'Rust',
                stars: 0,
              },
              {
                name: 'realtime-board',
                description: 'Collaborative whiteboard with CRDT-based sync.',
                url: 'https://github.com/octocat/realtime-board',
                language: 'TypeScript',
                stars: 0,
              },
            ],
          },
          'projects',
        ),
        createSection(
          'techStack',
          {
            heading: '⚡ Stack',
            style: 'logos',
            groups: [
              { label: 'Build', items: ['TypeScript', 'React', 'Next.js', 'Tailwind CSS'] },
              { label: 'Run', items: ['Node.js', 'PostgreSQL', 'Docker', 'Cloudflare'] },
            ],
          },
          'tech',
        ),
        createSection(
          'githubStats',
          {
            heading: '🌍 Open Source',
            username: '',
            cards: ['stats', 'languages', 'activity'],
            theme: 'radical',
            layout: 'row',
          },
          'stats',
        ),
        createSection(
          'contact',
          {
            heading: '🤝 Let’s Build Something',
            message: 'Available for product engineering and architecture work.',
            email: 'hello@example.com',
            alignment: 'center',
          },
          'contact',
        ),
        createSection(
          'socialLinks',
          { heading: '📣 Follow Along', style: 'badges', links: links('x', 'linkedin', 'github') },
          'social',
        ),
        createSection('footer', { text: '🚀 Thanks for scrolling this far.' }, 'footer'),
      ],
    ),
  },
  {
    slug: 'creative-developer',
    name: 'Creative Developer',
    description: 'Expressive colours, an animated intro, and a warm, personal voice.',
    category: 'Creative',
    tags: ['creative', 'colorful', 'animated'],
    accent: '#F472B6',
    config: config(
      'Creative Developer',
      {
        mode: 'dark',
        accent: '#F472B6',
        accentSecondary: '#A78BFA',
        background: '#1A1025',
        surface: '#241633',
        text: '#FAE8FF',
        muted: '#C4B5FD',
        font: 'serif',
      },
      [
        createSection(
          'hero',
          {
            headline: 'Code is a creative medium.',
            subtitle: 'I make playful, useful things for the web.',
            tagline: '',
            bannerStyle: 'typing',
            typingLines: ['creative developer', 'interface tinkerer', 'open source optimist'],
            alignment: 'center',
          },
          'hero',
        ),
        createSection(
          'about',
          {
            heading: '🎨 Hello',
            bio: 'I mix engineering with design: small interactions, expressive typography, and tools that feel good to use. My favourite projects sit somewhere between art and utility.',
            layout: 'both',
            highlights: [
              '🖌️ Interaction design and creative coding',
              '🧩 Design systems with personality',
              '📚 Teaching and writing about the web',
            ],
            alignment: 'center',
          },
          'about',
        ),
        createSection(
          'featuredProjects',
          {
            heading: '🪄 Things I Made',
            layout: 'cards',
            projects: [
              {
                name: 'generative-posters',
                description: 'Browser-based generative art for the print shop.',
                url: 'https://github.com/octocat/generative-posters',
                language: 'JavaScript',
                stars: 0,
              },
              {
                name: 'tiny-motion',
                description: 'A tiny library of handcrafted UI animations.',
                url: 'https://github.com/octocat/tiny-motion',
                language: 'TypeScript',
                stars: 0,
              },
            ],
          },
          'projects',
        ),
        createSection(
          'techStack',
          {
            heading: '🎮 Playground',
            style: 'logos',
            groups: [
              { label: '', items: ['TypeScript', 'React', 'Svelte', 'CSS', 'Three.js', 'Figma'] },
            ],
          },
          'tech',
        ),
        createSection(
          'socialLinks',
          {
            heading: '💌 Say Hi',
            style: 'badges',
            links: links('website', 'bluesky', 'github'),
          },
          'social',
        ),
        createSection('footer', { text: '☕ Made with curiosity and too much coffee.' }, 'footer'),
      ],
    ),
  },
  {
    slug: 'open-source-maintainer',
    name: 'Open Source Maintainer',
    description: 'Lead with your projects: a stars table, trophies, activity, and a sponsor ask.',
    category: 'Open Source',
    tags: ['open source', 'light', 'projects'],
    accent: '#16A34A',
    config: config(
      'Open Source Maintainer',
      { ...LIGHT_THEME, accent: '#16A34A', accentSecondary: '#0D9488' },
      [
        createSection(
          'hero',
          {
            headline: 'Maintaining the tools you depend on.',
            subtitle: 'Open-source maintainer and occasional conference speaker.',
            tagline: '🛠️ Issues triaged, releases shipped, docs kept honest.',
            bannerStyle: 'gradient',
            alignment: 'center',
          },
          'hero',
        ),
        createSection(
          'featuredProjects',
          {
            heading: '📦 Projects I Maintain',
            layout: 'table',
            projects: [
              {
                name: 'fast-config',
                description: 'Typed configuration loading with zero dependencies.',
                url: 'https://github.com/octocat/fast-config',
                language: 'TypeScript',
                stars: 0,
              },
              {
                name: 'pg-migrate-lite',
                description: 'Tiny, reversible PostgreSQL migrations.',
                url: 'https://github.com/octocat/pg-migrate-lite',
                language: 'Go',
                stars: 0,
              },
              {
                name: 'lint-rules',
                description: 'Opinionated lint rules for large monorepos.',
                url: 'https://github.com/octocat/lint-rules',
                language: 'JavaScript',
                stars: 0,
              },
            ],
          },
          'projects',
        ),
        createSection(
          'about',
          {
            heading: '🧭 How I Work',
            bio: 'I care about small APIs, clear changelogs, and friendly issue threads. New contributors are always welcome — look for issues labelled “good first issue”.',
            layout: 'both',
            highlights: [
              '🏷️ Semantic versioning and written release notes for every version',
              '🔒 Security reports answered within 48 hours',
              '🕐 Maintainer office hours every other Friday',
            ],
          },
          'about',
        ),
        createSection(
          'githubStats',
          {
            heading: '📈 Activity',
            username: '',
            cards: ['stats', 'trophies', 'activity'],
            theme: 'light',
            layout: 'column',
          },
          'stats',
        ),
        createSection(
          'contact',
          {
            heading: '💚 Support the Work',
            message:
              'If my projects save you time, sponsoring keeps them maintained. For security issues, please email rather than opening a public issue.',
            email: 'hello@example.com',
            alignment: 'center',
          },
          'contact',
        ),
        createSection(
          'socialLinks',
          {
            heading: '🌐 Elsewhere',
            style: 'compact',
            links: links('github', 'mastodon', 'website'),
          },
          'social',
        ),
        createSection('footer', { text: '🙌 Thanks for using open source.' }, 'footer'),
      ],
    ),
  },
  {
    slug: 'early-career',
    name: 'Early Career',
    description:
      'For students and new grads: what you are learning, what you built, and what’s next.',
    category: 'Early Career',
    tags: ['student', 'new grad', 'light'],
    accent: '#2563EB',
    config: config(
      'Early Career',
      { ...LIGHT_THEME, accent: '#2563EB', accentSecondary: '#7C3AED' },
      [
        createSection(
          'hero',
          {
            headline: 'Hi, I’m Sam.',
            subtitle: 'Computer science student who likes building things that work.',
            tagline: '',
            bannerStyle: 'typing',
            typingLines: ['CS student', 'aspiring backend engineer', 'hackathon regular'],
            alignment: 'center',
          },
          'hero',
        ),
        createSection(
          'about',
          {
            heading: '🙋 About Me',
            bio: 'I’m in my final year studying computer science. I enjoy backend development, databases, and making tools that help other students.',
            layout: 'both',
            highlights: [
              '🌱 Currently learning: Rust and distributed systems',
              '🔭 Looking for: a software engineering internship or graduate role',
              '💬 Ask me about: my hackathon projects',
            ],
          },
          'about',
        ),
        createSection(
          'featuredProjects',
          {
            heading: '🚀 Projects',
            layout: 'list',
            projects: [
              {
                name: 'study-planner',
                description: 'Course scheduling app used by 200+ students at my university.',
                url: 'https://github.com/octocat/study-planner',
                language: 'TypeScript',
                stars: 0,
              },
              {
                name: 'hackathon-bot',
                description: 'Discord bot that matched teammates at a 300-person hackathon.',
                url: 'https://github.com/octocat/hackathon-bot',
                language: 'Python',
                stars: 0,
              },
              {
                name: 'tiny-db',
                description: 'A key-value store written to learn how databases work.',
                url: 'https://github.com/octocat/tiny-db',
                language: 'Rust',
                stars: 0,
              },
            ],
          },
          'projects',
        ),
        createSection(
          'techStack',
          {
            heading: '🛠️ Skills',
            style: 'logos',
            groups: [
              { label: 'Comfortable with', items: ['Python', 'TypeScript', 'React', 'PostgreSQL', 'Git'] },
              { label: 'Learning', items: ['Rust', 'Docker', 'Kubernetes'] },
            ],
          },
          'tech',
        ),
        createSection(
          'githubStats',
          {
            heading: '📊 GitHub',
            username: '',
            cards: ['stats', 'streak'],
            theme: 'light',
            layout: 'row',
          },
          'stats',
        ),
        createSection(
          'socialLinks',
          { heading: '📫 Reach Me', style: 'badges', links: links('linkedin', 'github', 'email') },
          'social',
        ),
        createSection('footer', { text: '😊 Thanks for reading — feedback welcome.' }, 'footer'),
      ],
    ),
  },
  {
    slug: 'data-ml-engineer',
    name: 'Data & ML',
    description:
      'For data scientists and ML engineers: models, pipelines, and the results they drove.',
    category: 'Data',
    tags: ['data', 'machine learning', 'dark'],
    accent: '#F59E0B',
    config: config(
      'Data & ML',
      {
        mode: 'dark',
        accent: '#F59E0B',
        accentSecondary: '#10B981',
        background: '#111111',
        surface: '#1C1917',
        text: '#FAFAF9',
        muted: '#A8A29E',
      },
      [
        createSection(
          'hero',
          {
            headline: 'Turning data into decisions.',
            subtitle: 'Machine learning engineer working on recommendation systems.',
            tagline: '🤖 Python · PyTorch · SQL · MLOps',
            bannerStyle: 'gradient',
            alignment: 'center',
          },
          'hero',
        ),
        createSection(
          'intro',
          {
            heading: '🔬 What I Work On',
            text: 'I build models that ship, not just notebooks: feature pipelines, training and evaluation at scale, and the monitoring that tells us when a model has drifted.',
            alignment: 'left',
          },
          'intro',
        ),
        createSection(
          'featuredProjects',
          {
            heading: '📌 Selected Projects',
            layout: 'cards',
            projects: [
              {
                name: 'feature-store-lite',
                description: 'Point-in-time correct features for offline and online use.',
                url: 'https://github.com/octocat/feature-store-lite',
                language: 'Python',
                stars: 0,
              },
              {
                name: 'eval-harness',
                description: 'Reproducible model evaluation with versioned datasets.',
                url: 'https://github.com/octocat/eval-harness',
                language: 'Python',
                stars: 0,
              },
            ],
          },
          'projects',
        ),
        createSection(
          'techStack',
          {
            heading: '🧰 Toolbox',
            style: 'logos',
            groups: [
              { label: 'Modelling', items: ['Python', 'PyTorch', 'TensorFlow', 'scikit-learn', 'OpenCV'] },
              { label: 'Data', items: ['PostgreSQL', 'Kafka', 'Elasticsearch', 'Redis'] },
              { label: 'Serving', items: ['FastAPI', 'Docker', 'Kubernetes', 'Google Cloud'] },
            ],
          },
          'tech',
        ),
        createSection(
          'githubStats',
          {
            heading: '📊 GitHub',
            username: '',
            cards: ['stats', 'languages'],
            theme: 'gruvbox',
            layout: 'row',
          },
          'stats',
        ),
        createSection(
          'socialLinks',
          {
            heading: '🤝 Connect',
            style: 'badges',
            links: links('linkedin', 'medium', 'github'),
          },
          'social',
        ),
        createSection('footer', { text: '📈 All models are wrong; some are useful.' }, 'footer'),
      ],
    ),
  },
  {
    slug: 'writer-devrel',
    name: 'Writer & DevRel',
    description:
      'For developer advocates and technical writers: talks, articles, and where to follow.',
    category: 'Writing',
    tags: ['writing', 'devrel', 'serif'],
    accent: '#B45309',
    config: config(
      'Writer & DevRel',
      {
        ...LIGHT_THEME,
        accent: '#B45309',
        accentSecondary: '#DB2777',
        background: '#FFFBF5',
        surface: '#FEF3E2',
        text: '#1C1917',
        muted: '#57534E',
        font: 'serif',
      },
      [
        createSection(
          'hero',
          {
            headline: 'I explain hard things simply.',
            subtitle: 'Developer advocate, writer, and conference speaker.',
            tagline: '✍️ Docs · Tutorials · Talks',
            bannerStyle: 'gradient',
            alignment: 'left',
          },
          'hero',
        ),
        createSection(
          'intro',
          {
            heading: '👋 Hello',
            text: 'I help developers get from “what is this?” to “it works” as fast as possible. I write tutorials, give talks, and work with engineering teams on docs people actually read.',
            alignment: 'left',
          },
          'intro',
        ),
        createSection(
          'featuredProjects',
          {
            heading: '📝 Recent Writing & Talks',
            layout: 'list',
            projects: [
              {
                name: 'A gentle guide to WebSockets',
                description: 'Tutorial series, from first connection to scaling.',
                url: 'https://dev.to/octocat',
                language: 'Article',
                stars: 0,
              },
              {
                name: 'Docs as a product',
                description: 'Talk on treating documentation like a shipped feature.',
                url: 'https://youtube.com/@octocat',
                language: 'Talk',
                stars: 0,
              },
              {
                name: 'example-apps',
                description: 'Small, complete sample apps that accompany my tutorials.',
                url: 'https://github.com/octocat/example-apps',
                language: 'Code',
                stars: 0,
              },
            ],
          },
          'projects',
        ),
        createSection(
          'contact',
          {
            heading: '🎤 Speaking & Collaboration',
            message:
              'I’m happy to speak at meetups and conferences, review docs, or co-write a tutorial. Email works best.',
            email: 'hello@example.com',
            alignment: 'left',
          },
          'contact',
        ),
        createSection(
          'socialLinks',
          {
            heading: '📚 Read & Follow',
            style: 'badges',
            links: links('devto', 'hashnode', 'youtube', 'bluesky'),
          },
          'social',
        ),
        createSection(
          'footer',
          { text: '📖 Thanks for reading.', alignment: 'left', showAttribution: false },
          'footer',
        ),
      ],
    ),
  },
  {
    slug: 'friendly-developer',
    name: 'Friendly Developer',
    description:
      'A warm, emoji-rich profile: a friendly hello, About Me bullets, contact links and a row of real logo icons.',
    category: 'Personal',
    tags: ['friendly', 'emoji', 'icons', 'dark'],
    accent: '#38BDF8',
    config: config('Friendly Developer', { accent: '#38BDF8', accentSecondary: '#A78BFA' }, [
      createSection(
        'hero',
        {
          headline: '👋 Hello there! I’m Alex!',
          subtitle: '',
          tagline: '',
          bannerStyle: 'none',
          alignment: 'left',
        },
        'hero',
      ),
      createSection(
        'intro',
        {
          heading: '',
          text: '🧑‍💻 A passionate and motivated software developer with hands-on experience in mobile and web development. I’m always eager to explore new technologies and keep sharpening my skills.',
          alignment: 'left',
          imageUrl: '',
        },
        'intro',
      ),
      createSection(
        'about',
        {
          heading: '🚀 About Me',
          bio: '',
          layout: 'bullets',
          alignment: 'left',
          highlights: [
            '📱 Mobile app developer using React Native',
            '🌐 Web developer (front end & back end)',
            '🧠 Currently learning more about Node.js, Supabase and MongoDB',
            '⚙️ Enjoys debugging, troubleshooting and improving UI/UX',
            '💼 Interested in combining tech with business ideas',
            '📍 Based on planet Earth',
          ],
        },
        'about',
      ),
      createSection(
        'contact',
        {
          heading: '📫 Connect With Me',
          message: 'Feel free to reach out or collaborate on projects!',
          email: 'hello@example.com',
          alignment: 'left',
        },
        'contact',
      ),
      createSection(
        'socialLinks',
        { heading: '', style: 'list', links: links('linkedin', 'github', 'website') },
        'social',
      ),
      createSection(
        'techStack',
        {
          heading: '🧰 Languages and Tools',
          style: 'logos',
          groups: [
            {
              label: '',
              items: [
                'JavaScript',
                'TypeScript',
                'HTML',
                'CSS',
                'React',
                'React Native',
                'Node.js',
                'Express',
                'MongoDB',
                'MySQL',
                'Supabase',
                'Tailwind CSS',
                'Git',
                'PHP',
              ],
            },
          ],
        },
        'tech',
      ),
      createSection(
        'githubStats',
        {
          heading: '📊 GitHub Stats',
          username: '',
          cards: ['stats', 'languages'],
          theme: 'tokyonight',
          layout: 'row',
        },
        'stats',
      ),
      createSection(
        'footer',
        { text: 'Thanks for visiting my profile! 😄', alignment: 'left', showAttribution: false },
        'footer',
      ),
    ]),
  },
  {
    slug: 'mobile-developer',
    name: 'Mobile Developer',
    description:
      'For React Native, Flutter and native app developers: the apps you shipped and the stack behind them.',
    category: 'Mobile',
    tags: ['mobile', 'react native', 'icons', 'dark'],
    accent: '#61DAFB',
    config: config(
      'Mobile Developer',
      {
        mode: 'dark',
        accent: '#61DAFB',
        accentSecondary: '#3FCF8E',
        background: '#0D1117',
        surface: '#161B22',
        text: '#E6EDF3',
        muted: '#8B949E',
      },
      [
        createSection(
          'hero',
          {
            headline: 'Building apps that live in your pocket.',
            subtitle: 'Mobile developer shipping cross-platform apps.',
            tagline: '📱 React Native · Supabase · Firebase',
            bannerStyle: 'gradient',
            alignment: 'center',
          },
          'hero',
        ),
        createSection(
          'about',
          {
            heading: '📱 About Me',
            bio: 'I build smooth, offline-friendly mobile apps and the backends that power them, from the first sketch in Figma to the release in the stores.',
            layout: 'both',
            alignment: 'left',
            highlights: [
              '📲 Shipped apps to the App Store and Google Play',
              '⚡ Real-time features with Supabase and Firebase',
              '🎨 Pixel-perfect UI with smooth animations',
              '🌱 Currently exploring Flutter and Kotlin',
            ],
          },
          'about',
        ),
        createSection(
          'techStack',
          {
            heading: '🛠️ Tech Stack',
            style: 'logos',
            groups: [
              { label: 'Mobile', items: ['React Native', 'Flutter', 'Kotlin', 'Swift'] },
              {
                label: 'Backend',
                items: ['Supabase', 'Firebase', 'Node.js', 'PostgreSQL', 'MongoDB'],
              },
              { label: 'Tools', items: ['TypeScript', 'Figma', 'Git', 'VS Code', 'Postman'] },
            ],
          },
          'tech',
        ),
        createSection(
          'featuredProjects',
          {
            heading: '📲 Apps I’ve Built',
            layout: 'cards',
            projects: [
              {
                name: 'habit-tracker',
                description: 'Offline-first habit tracker with streaks and reminders.',
                url: 'https://github.com/octocat/habit-tracker',
                language: 'TypeScript',
                stars: 0,
              },
              {
                name: 'campus-eats',
                description: 'Food ordering app with real-time order tracking.',
                url: 'https://github.com/octocat/campus-eats',
                language: 'TypeScript',
                stars: 0,
              },
            ],
          },
          'projects',
        ),
        createSection(
          'githubStats',
          {
            heading: '📊 GitHub Stats',
            username: '',
            cards: ['stats', 'streak'],
            theme: 'tokyonight',
            layout: 'row',
          },
          'stats',
        ),
        createSection(
          'socialLinks',
          {
            heading: '🤝 Let’s Connect',
            style: 'badges',
            links: links('linkedin', 'github', 'email'),
          },
          'social',
        ),
        createSection('footer', { text: '📱 Thanks for stopping by!' }, 'footer'),
      ],
    ),
  },
];

export function getTemplate(slug: string): TemplateDefinition | undefined {
  return officialTemplates.find((template) => template.slug === slug);
}
