import { useMemo } from 'react';
import { cn } from '../lib/cn';
import { renderMarkdown } from '../lib/markdown';

export function MarkdownView({
  markdown,
  className,
  emptyLabel = 'Nothing to preview yet.',
}: {
  markdown: string;
  className?: string;
  emptyLabel?: string;
}) {
  const html = useMemo(() => renderMarkdown(markdown), [markdown]);

  if (!markdown.trim()) {
    return <p className={cn('py-10 text-center text-sm text-muted', className)}>{emptyLabel}</p>;
  }

  return (
    <div
      className={cn('markdown-body', className)}
      // Sanitized with DOMPurify inside renderMarkdown.
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
