/** Text, URL, and identifier safety helpers shared by the API and the renderers. */

const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function stripControlChars(value: string): string {
  return value.replace(CONTROL_CHARS, '');
}

export function normalizeText(value: string): string {
  return stripControlChars(value).replace(/\r\n?/g, '\n');
}

/** Only http(s) and mailto URLs (plus empty values) may reach generated Markdown. */
export function isSafeUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (/^(javascript|vbscript|data|file|ftp):/i.test(trimmed)) return false;
  if (/^mailto:/i.test(trimmed)) return /^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(trimmed);
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const url = new URL(trimmed);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
      return false;
    }
  }
  // Protocol-relative URLs inherit https on GitHub.
  if (/^\/\/[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) return true;
  // Relative repository paths (used by exported READMEs for generated assets).
  if (
    !trimmed.includes('..') &&
    /^[A-Za-z0-9._~%/-]+$/.test(trimmed) &&
    !trimmed.startsWith('//')
  ) {
    return true;
  }
  return false;
}

export function safeUrl(value: string): string {
  const trimmed = value.trim();
  if (!isSafeUrl(trimmed)) return '';
  return trimmed.replace(/ /g, '%20').replace(/\)/g, '%29');
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

/** Escape Markdown/HTML control characters in user-provided inline text. */
export function escapeMarkdown(value: string): string {
  return stripControlChars(value)
    .replace(/\\/g, '\\\\')
    .replace(/([`*_[\]<>|~])/g, '\\$1')
    .replace(/\n+/g, ' ');
}

/** Escape a value used as Markdown image/link alt text. */
export function escapeAltText(value: string): string {
  return escapeMarkdown(value).replace(/([!])/g, '\\$1');
}

/** Escape a value used inside a Markdown table cell (escapeMarkdown already escapes pipes). */
export function escapeTableCell(value: string): string {
  return escapeMarkdown(value);
}

export function escapeHtml(value: string): string {
  return stripControlChars(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Escape free-form body text while keeping paragraph structure.
 * Single newlines become Markdown hard breaks, blank lines become paragraphs.
 */
export function formatParagraphs(value: string, options: { keepBreaks?: boolean } = {}): string {
  const blocks = normalizeText(value)
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);
  return blocks
    .map((block) =>
      block
        .split('\n')
        .map((line) => escapeMarkdown(line.trim()))
        .join(options.keepBreaks === false ? '\n' : '  \n'),
    )
    .join('\n\n');
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export function truncate(value: string, max = 80): string {
  const trimmed = value.trim();
  return trimmed.length <= max ? trimmed : `${trimmed.slice(0, max - 1).trimEnd()}…`;
}

/** RFC 4122 v4 identifier; `crypto.randomUUID` exists in Node 20+ and all modern browsers. */
export function randomId(): string {
  const cryptoApi = globalThis.crypto;
  if (cryptoApi && typeof cryptoApi.randomUUID === 'function') return cryptoApi.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = (Math.random() * 16) | 0;
    const value = char === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
