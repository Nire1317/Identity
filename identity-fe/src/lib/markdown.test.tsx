import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { renderMarkdown } from './markdown';

describe('renderMarkdown', () => {
  it('renders GitHub-flavoured Markdown', () => {
    const html = renderMarkdown(
      '## About Me\n\nI build **tools** and [docs](https://example.com).',
    );
    expect(html).toContain('<h2>About Me</h2>');
    expect(html).toContain('<strong>tools</strong>');
    expect(html).toContain('href="https://example.com"');
  });

  it('strips scripts, event handlers and javascript URLs', () => {
    const html = renderMarkdown(
      '<script>alert(1)</script>\n\n<img src="x" onerror="alert(2)" />\n\n[bad](javascript:alert(3))',
    );
    expect(html).not.toContain('<script');
    expect(html).not.toContain('onerror');
    expect(html).not.toContain('javascript:');
  });

  it('keeps alignment attributes used by README sections', () => {
    const html = renderMarkdown('<p align="center"><strong>Centered</strong></p>');
    expect(html).toContain('align="center"');
  });

  it('keeps inline SVG data URIs inside images', () => {
    const svg =
      'data:image/svg+xml;charset=utf-8,' +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg"><rect width="10" height="10"/></svg>',
      );
    const html = renderMarkdown(`<p align="center"><img src="${svg}" alt="banner" /></p>`);
    expect(html).toContain('data:image/svg+xml');
    expect(html).toContain('alt="banner"');
  });

  it('renders GFM tables and badges markdown', () => {
    const html = renderMarkdown(
      '| Project | Stars |\n| --- | --- |\n| Forge | 12 |\n\n[![Build](https://img.shields.io/badge/build-passing-green)](https://example.com)',
    );
    expect(html).toContain('<table>');
    expect(html).toContain('img.shields.io');
  });
});

describe('MarkdownView', () => {
  it('renders sanitized HTML into the document', async () => {
    const { MarkdownView } = await import('../components/MarkdownView');
    render(<MarkdownView markdown={'# Hello\n\nWorld'} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Hello' })).toBeInTheDocument();
  });
});
