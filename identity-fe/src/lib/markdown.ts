import DOMPurify from 'dompurify';
import { marked } from 'marked';

marked.setOptions({ gfm: true, breaks: false });

/**
 * README Markdown is authored by the user, so it is always sanitized before it reaches
 * the DOM. Images may carry `data:` URIs (inline SVG previews), which DOMPurify permits
 * for image sources only.
 */
export function renderMarkdown(markdown: string): string {
  const html = marked.parse(markdown, { async: false }) as string;
  return DOMPurify.sanitize(html, {
    ADD_ATTR: ['align', 'target', 'rel'],
    USE_PROFILES: { html: true },
  });
}

export function markdownToPlainText(markdown: string): string {
  const html = marked.parse(markdown, { async: false }) as string;
  const container = document.createElement('div');
  container.innerHTML = html;
  return (container.textContent ?? '').trim();
}
