import { escapeHtml, FONT_STACKS, type FontFamily } from '@profileforge/shared';

/** Only literal hex colors are allowed into SVG output. */
export function safeColor(value: string, fallback = '#6366F1'): string {
  return /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value.trim()) ? value.trim() : fallback;
}

export function escapeXml(value: string): string {
  return escapeHtml(value);
}

function fontFamily(font: FontFamily | undefined): string {
  return escapeHtml(FONT_STACKS[font ?? 'sans']);
}

export function wrapText(value: string, maxChars: number, maxLines = 2): string[] {
  const words = value.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > maxChars && current) {
      lines.push(current);
      current = word;
      if (lines.length === maxLines) break;
    } else {
      current = candidate;
    }
  }
  if (lines.length < maxLines && current) lines.push(current);
  if (words.length > 0 && lines.length === 0) lines.push(value.slice(0, maxChars));
  return lines.map((line) => (line.length > maxChars ? `${line.slice(0, maxChars - 1)}…` : line));
}

export interface BannerOptions {
  title: string;
  subtitle?: string;
  accent: string;
  accentSecondary: string;
  background: string;
  text: string;
  muted: string;
  font?: FontFamily;
  width?: number;
  height?: number;
}

function bannerShell(
  options: BannerOptions,
  inner: string,
  height: number,
  extraDefs = '',
): string {
  const width = options.width ?? 900;
  const accent = safeColor(options.accent);
  const secondary = safeColor(options.accentSecondary, '#22D3EE');
  const background = safeColor(options.background, '#0B1120');
  const text = safeColor(options.text, '#E5E7EB');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(options.title)}">
  <defs>
    <linearGradient id="pf-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${background}"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0.28"/>
    </linearGradient>
    <linearGradient id="pf-accent" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${accent}"/>
      <stop offset="100%" stop-color="${secondary}"/>
    </linearGradient>
    <pattern id="pf-grid" width="32" height="32" patternUnits="userSpaceOnUse">
      <path d="M 32 0 L 0 0 0 32" fill="none" stroke="${text}" stroke-opacity="0.06" stroke-width="1"/>
    </pattern>
    <radialGradient id="pf-glow" cx="0.85" cy="0.1" r="0.9">
      <stop offset="0%" stop-color="${secondary}" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="${secondary}" stop-opacity="0"/>
    </radialGradient>
    ${extraDefs}
  </defs>
  <rect width="${width}" height="${height}" rx="18" fill="url(#pf-bg)"/>
  <rect width="${width}" height="${height}" rx="18" fill="url(#pf-grid)"/>
  <rect width="${width}" height="${height}" rx="18" fill="url(#pf-glow)"/>
  <rect x="0" y="0" width="${width}" height="${height}" rx="18" fill="none" stroke="${text}" stroke-opacity="0.12"/>
  ${inner}
</svg>
`;
}

export function heroBannerSvg(options: BannerOptions): string {
  const width = options.width ?? 900;
  const accent = safeColor(options.accent);
  const secondary = safeColor(options.accentSecondary, '#22D3EE');
  const text = safeColor(options.text, '#E5E7EB');
  const muted = safeColor(options.muted, '#94A3B8');
  const titleLines = wrapText(options.title || 'Developer', 30, 2);
  const subtitleLines = options.subtitle ? wrapText(options.subtitle, 64, 2) : [];
  const titleSize = titleLines.length > 1 ? 40 : 44;
  const startY = subtitleLines.length > 0 ? 112 : 128;
  // Baseline of the last line of text; the banner grows so the accent bar stays below it.
  const lastTextY =
    subtitleLines.length > 0
      ? startY + titleLines.length * (titleSize + 8) + 12 + (subtitleLines.length - 1) * 24
      : startY + (titleLines.length - 1) * (titleSize + 8);
  const height = Math.max(subtitleLines.length > 0 ? 250 : 210, lastTextY + 64);

  const title = titleLines
    .map(
      (line, index) =>
        `<text x="64" y="${startY + index * (titleSize + 8)}" font-family="${fontFamily(options.font)}" font-size="${titleSize}" font-weight="700" fill="${text}">${escapeXml(line)}</text>`,
    )
    .join('\n  ');

  const subtitle = subtitleLines
    .map(
      (line, index) =>
        `<text x="64" y="${startY + titleLines.length * (titleSize + 8) + 12 + index * 24}" font-family="${fontFamily(options.font)}" font-size="17" fill="${muted}">${escapeXml(line)}</text>`,
    )
    .join('\n  ');

  const inner = `<g>
  <rect x="64" y="46" width="132" height="26" rx="13" fill="${accent}" fill-opacity="0.16"/>
  <circle cx="79" cy="59" r="4" fill="url(#pf-accent)"/>
  <text x="90" y="64" font-family="${fontFamily(options.font)}" font-size="11" letter-spacing="2" fill="${accent}">README</text>
  ${title}
  ${subtitle}
  <rect x="64" y="${height - 38}" width="${Math.min(width - 128, 240)}" height="4" rx="2" fill="url(#pf-accent)"/>
  <circle cx="${width - 90}" cy="${height / 2}" r="66" fill="none" stroke="${accent}" stroke-opacity="0.28"/>
  <circle cx="${width - 90}" cy="${height / 2}" r="40" fill="none" stroke="${secondary}" stroke-opacity="0.35"/>
  <circle cx="${width - 90}" cy="${height / 2}" r="14" fill="url(#pf-accent)"/>
</g>`;

  return bannerShell(options, inner, height);
}

export interface TypingOptions extends BannerOptions {
  lines: string[];
  /** Loop length in seconds; each line is revealed in sequence. */
  duration?: number;
}

export function typingBannerSvg(options: TypingOptions): string {
  const width = options.width ?? 900;
  const lines = (options.lines.length > 0 ? options.lines : ['Building things']).slice(0, 5);
  const accent = safeColor(options.accent);
  const secondary = safeColor(options.accentSecondary, '#22D3EE');
  const text = safeColor(options.text, '#E5E7EB');
  const muted = safeColor(options.muted, '#94A3B8');
  const duration = Math.max(4, options.duration ?? lines.length * 2.4);
  const height = options.height ?? 220;
  const lineHeight = 38;
  const top = height / 2 - ((lines.length - 1) * lineHeight) / 2;

  const rows = lines
    .map((line, index) => {
      const start = ((index * duration) / lines.length).toFixed(2);
      const end = (((index + 1) * duration) / lines.length).toFixed(2);
      return `<g opacity="0">
    <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.06;0.92;1" dur="${duration}s" begin="${start}s" repeatCount="indefinite"/>
    <text x="112" y="${top + index * lineHeight}" font-family="${fontFamily(options.font)}" font-size="30" font-weight="600" fill="${text}">${escapeXml(line)}</text>
    <rect x="86" y="${top + index * lineHeight - 10}" width="6" height="14" fill="url(#pf-accent)">
      <animate attributeName="opacity" values="1;1;0;0" keyTimes="0;0.5;0.5;1" dur="1s" repeatCount="indefinite"/>
    </rect>
  </g>`;
    })
    .join('\n  ');

  const inner = `<g>
  <rect x="64" y="34" width="${width - 128}" height="${height - 68}" rx="14" fill="${safeColor(options.background, '#0B1120')}" fill-opacity="0.72" stroke="${text}" stroke-opacity="0.12"/>
  <circle cx="88" cy="58" r="5" fill="#F87171"/><circle cx="106" cy="58" r="5" fill="#FBBF24"/><circle cx="124" cy="58" r="5" fill="#34D399"/>
  <text x="${width - 96}" y="62" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" fill="${muted}" text-anchor="end">profile.md</text>
  <text x="86" y="${top - 14}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="13" fill="${accent}">$ whoami</text>
  ${rows}
  <rect x="86" y="${top + (lines.length - 1) * lineHeight + 10}" width="120" height="3" rx="1.5" fill="url(#pf-accent)" opacity="0.7"/>
</g>`;

  return bannerShell(options, inner, height);
}

export interface BadgeOptions {
  label: string;
  value?: string;
  color?: string;
  textColor?: string;
  style?: 'flat' | 'pill';
}

export function badgeSvg(options: BadgeOptions): string {
  const label = options.label || 'badge';
  const value = options.value ?? '';
  const color = safeColor(options.color ?? '#6366F1');
  const textColor = safeColor(options.textColor ?? '#FFFFFF', '#FFFFFF');
  const height = 28;
  const charWidth = 7.1;
  const labelWidth = Math.round(label.length * charWidth) + 20;
  const valueWidth = value ? Math.round(value.length * charWidth) + 20 : 0;
  const width = labelWidth + valueWidth;
  const radius = options.style === 'pill' ? height / 2 : 4;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(label)}${value ? `: ${escapeXml(value)}` : ''}">
  <rect width="${width}" height="${height}" rx="${radius}" fill="${color}"/>
  <text x="${labelWidth / 2}" y="18" font-family="Verdana, Geneva, sans-serif" font-size="12" fill="${textColor}" text-anchor="middle">${escapeXml(label)}</text>
  ${value ? `<rect x="${labelWidth}" width="${valueWidth}" height="${height}" rx="${radius}" fill="${textColor}" fill-opacity="0.18"/><text x="${labelWidth + valueWidth / 2}" y="18" font-family="Verdana, Geneva, sans-serif" font-size="12" fill="${textColor}" text-anchor="middle">${escapeXml(value)}</text>` : ''}
</svg>
`;
}

export function dividerSvg(options: {
  accent: string;
  accentSecondary: string;
  width?: number;
}): string {
  const width = options.width ?? 900;
  const accent = safeColor(options.accent);
  const secondary = safeColor(options.accentSecondary, '#22D3EE');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="24" viewBox="0 0 ${width} 24" role="presentation">
  <defs>
    <linearGradient id="pf-divider" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0"/>
      <stop offset="50%" stop-color="${secondary}" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <path d="M 0 12 C ${width * 0.25} 2, ${width * 0.75} 22, ${width} 12" fill="none" stroke="url(#pf-divider)" stroke-width="2"/>
</svg>
`;
}

/** Base64-encode an SVG for inline preview (works in browsers and Node tests). */
export function svgToDataUri(svg: string): string {
  const encoder = new TextEncoder();
  const bytes = encoder.encode(svg);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  const base64 =
    typeof btoa === 'function'
      ? btoa(binary)
      : ((
          globalThis as {
            Buffer?: {
              from: (value: string, encoding: string) => { toString: (enc: string) => string };
            };
          }
        ).Buffer?.from(binary, 'binary').toString('base64') ?? '');
  return `data:image/svg+xml;base64,${base64}`;
}
