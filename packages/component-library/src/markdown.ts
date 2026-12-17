import {
  escapeAltText,
  escapeHtml,
  escapeMarkdown,
  formatParagraphs,
  isValidEmail,
  safeUrl,
  type Alignment,
  type Theme,
} from '@profileforge/shared';

/** Everything a section renderer needs. Assets are resolved to hosted, relative, or inline URLs. */
export interface RenderContext {
  theme: Theme;
  sectionId: string;
  assetUrl: (filename: string) => string;
  /** Connected GitHub login, used as a fallback for stats cards. */
  username?: string;
}

export function createRenderContext(
  theme: Theme,
  assetUrl: (filename: string) => string,
  options: { sectionId?: string; username?: string } = {},
): RenderContext {
  return {
    theme,
    sectionId: options.sectionId ?? 'section',
    assetUrl,
    username: options.username,
  };
}

export function renderHeading(
  level: 1 | 2 | 3,
  text: string,
  alignment: Alignment = 'left',
): string {
  const clean = text.trim();
  if (!clean) return '';
  if (alignment === 'center') {
    return `<h${level} align="center">${escapeHtml(clean)}</h${level}>`;
  }
  return `${'#'.repeat(level)} ${escapeMarkdown(clean)}`;
}

export function renderParagraphs(text: string): string {
  return formatParagraphs(text);
}

export interface ImageOptions {
  src: string;
  alt: string;
  width?: number;
  align?: Alignment;
  link?: string;
  /** Trusted generated asset (may be an inline data URI during preview). */
  asset?: boolean;
}

export function renderImage(options: ImageOptions): string {
  const raw = options.src.trim();
  const isInlineSvg = options.asset === true && raw.startsWith('data:image/svg+xml;base64,');
  const src = isInlineSvg ? raw : safeUrl(raw);
  if (!src) return '';
  const alt = escapeAltText(options.alt || '');
  const image = `![${alt}](${src})`;
  const linked = options.link
    ? (() => {
        const href = safeUrl(options.link);
        return href ? `[${image}](${href})` : image;
      })()
    : image;

  // Centered images must use HTML: Markdown images have no alignment.
  if (options.align === 'center') {
    const width = options.width !== undefined ? ` width="${options.width}"` : '';
    const htmlImage = `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}"${width} />`;
    const href = options.link ? safeUrl(options.link) : '';
    const inner = href ? `<a href="${escapeHtml(href)}">${htmlImage}</a>` : htmlImage;
    return `<p align="center">${inner}</p>`;
  }
  return linked;
}

export function renderLink(text: string, url: string): string {
  const href = safeUrl(url);
  if (!href) return escapeMarkdown(text);
  return `[${escapeMarkdown(text)}](${href})`;
}

export function renderBullets(items: string[], alignment: Alignment = 'left'): string {
  const clean = items.map((item) => item.trim()).filter(Boolean);
  if (clean.length === 0) return '';
  if (alignment === 'center') {
    return clean.map((item) => `<p align="center">• ${escapeHtml(item)}</p>`).join('\n');
  }
  return clean.map((item) => `- ${escapeMarkdown(item)}`).join('\n');
}

export function renderEmail(email: string, label?: string): string {
  const clean = email.trim();
  if (!isValidEmail(clean)) return '';
  return `[${escapeMarkdown(label?.trim() || clean)}](mailto:${clean})`;
}

export type BadgeStyle = 'for-the-badge' | 'flat-square' | 'flat' | 'social';

function shieldsEncode(value: string): string {
  return encodeURIComponent(value.replace(/-/g, '--').replace(/_/g, '__')).replace(/%20/g, '_');
}

export interface ShieldsBadgeInput {
  label: string;
  message?: string;
  color: string;
  logo?: string;
  style?: BadgeStyle;
  logoColor?: string;
  labelColor?: string;
}

/**
 * shields.io draws a named logo in its brand colour unless told otherwise, and that is usually
 * the badge's own background (TypeScript, Node.js, LinkedIn…), so the logo vanishes. Pick white
 * or near-black by the background's luminance instead.
 */
export function badgeLogoColor(background: string): string {
  const hex = background.replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(hex)) return 'white';
  const [r, g, b] = [0, 2, 4].map((i) => {
    const channel = parseInt(hex.slice(i, i + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.45 ? '111111' : 'white';
}

export function shieldsBadgeUrl(input: ShieldsBadgeInput): string {
  const label = shieldsEncode(input.label || 'badge');
  const message = input.message ? `-${shieldsEncode(input.message)}` : '';
  const color = input.color.replace(/^#/, '').replace(/[^0-9a-fA-F]/g, '') || '6366F1';
  const params = new URLSearchParams();
  params.set('style', input.style ?? 'for-the-badge');
  if (input.logo) {
    params.set('logo', input.logo);
    params.set('logoColor', input.logoColor ?? badgeLogoColor(color));
  }
  if (input.labelColor) params.set('labelColor', input.labelColor.replace(/^#/, ''));
  return `https://img.shields.io/badge/${label}${message}-${color}?${params.toString()}`;
}

export function renderBadgeImage(options: {
  src: string;
  alt: string;
  href?: string;
  style?: 'html' | 'markdown';
}): string {
  const src = safeUrl(options.src);
  if (!src) return '';
  const alt = escapeAltText(options.alt);
  if (options.style === 'html') {
    const img = `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" />`;
    const href = options.href ? safeUrl(options.href) : '';
    return href ? `<a href="${escapeHtml(href)}">${img}</a>` : img;
  }
  const image = `![${alt}](${src})`;
  const href = options.href ? safeUrl(options.href) : '';
  return href ? `[${image}](${href})` : image;
}

/** Wrap a block of HTML-only content (badges, linked images) in a centered paragraph. */
export function centerBlock(content: string): string {
  return content.trim() ? `<p align="center">\n${content.trim()}\n</p>` : '';
}

export function joinBlocks(blocks: Array<string | false | null | undefined>): string {
  return blocks.filter((block): block is string => Boolean(block && block.trim())).join('\n\n');
}
