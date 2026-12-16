import { useMemo, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { buildReadme } from '@profileforge/markdown-engine';
import { svgToDataUri } from '@profileforge/asset-generator';
import type { ProjectConfig } from '@profileforge/shared';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Feedback';
import { Modal } from '../../components/ui/Modal';
import { copyToClipboard, downloadTextFile, filenameFromTitle } from '../../lib/download';

function kilobytes(text: string): string {
  return `${(new Blob([text]).size / 1024).toFixed(1)} KB`;
}

export function ExportDialog({
  open,
  onClose,
  config,
  onNotify,
}: {
  open: boolean;
  onClose: () => void;
  config: ProjectConfig;
  onNotify: (message: string, tone?: 'success' | 'error' | 'info') => void;
}) {
  const [copied, setCopied] = useState(false);

  const result = useMemo(() => {
    if (!open) return null;
    try {
      return { ...buildReadme(config, { assetMode: 'relative' }), failure: null as string | null };
    } catch (error) {
      return {
        markdown: '',
        assets: [],
        warnings: [],
        errors: [],
        failure: error instanceof Error ? error.message : 'Could not generate Markdown.',
      };
    }
  }, [config, open]);

  const assetFolder = useMemo(() => {
    const first = result?.assets[0]?.filename;
    return first?.includes('/') ? `${first.split('/')[0]}/` : null;
  }, [result]);

  if (!result) return null;

  const base = filenameFromTitle(config.title);

  const downloadAll = () => {
    downloadTextFile('README.md', result.markdown, 'text/markdown');

    // Each asset is downloaded individually; the folder prefix becomes part of the filename
    // so browsers do not flatten it silently.
    result.assets.forEach((asset, index) => {
      const name = `${base}-${asset.filename.split('/').pop() ?? `asset-${index}.svg`}`;
      window.setTimeout(
        () => downloadTextFile(name, asset.content, 'image/svg+xml'),
        150 * (index + 1),
      );
    });
    downloadTextFile(`${base}-config.json`, JSON.stringify(config, null, 2), 'application/json');
    onNotify('Download started: README.md, SVG assets and config.json.', 'success');
  };

  const copy = async () => {
    const ok = await copyToClipboard(result.markdown);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } else {
      onNotify('Copy failed. Select the Markdown manually.', 'error');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Export README"
      description="Download the Markdown and its generated images to commit them yourself."
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
          <Button
            variant="secondary"
            icon={copied ? <Check className="size-4" /> : <Copy className="size-4" />}
            onClick={() => void copy()}
            disabled={Boolean(result.failure)}
          >
            {copied ? 'Copied' : 'Copy Markdown'}
          </Button>
          <Button
            variant="primary"
            icon={<Download className="size-4" />}
            onClick={downloadAll}
            disabled={Boolean(result.failure)}
          >
            Download all files
          </Button>
        </>
      }
    >
      {result.failure ? (
        <Alert tone="danger" title="The README couldn’t be generated">
          {result.failure}
        </Alert>
      ) : (
        <div className="space-y-5">
          <p className="text-sm text-muted">
            <span className="font-mono text-xs text-ink">README.md</span> ·{' '}
            {kilobytes(result.markdown)} · {result.assets.length} image
            {result.assets.length === 1 ? '' : 's'} · config.json
          </p>

          {result.assets.length > 0 && (
            <section className="space-y-2">
              <h3 className="pf-label">Generated images</h3>
              <ul className="grid gap-2 sm:grid-cols-2">
                {result.assets.map((asset) => (
                  <li
                    key={asset.filename}
                    className="overflow-hidden rounded-lg border border-line"
                  >
                    <div className="flex h-24 items-center justify-center bg-subtle p-2">
                      <img
                        src={svgToDataUri(asset.content)}
                        alt={`Preview of ${asset.filename}`}
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                    <div className="flex items-center gap-2 border-t border-line px-3 py-2">
                      <span className="min-w-0 flex-1 truncate font-mono text-2xs text-ink">
                        {asset.filename}
                      </span>
                      <span className="shrink-0 text-2xs text-muted">
                        {kilobytes(asset.content)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          downloadTextFile(
                            asset.filename.split('/').pop() ?? 'asset.svg',
                            asset.content,
                            'image/svg+xml',
                          )
                        }
                        className="grid size-7 shrink-0 place-items-center rounded text-muted transition-colors hover:bg-wash hover:text-ink"
                        aria-label={`Download ${asset.filename}`}
                        title="Download"
                      >
                        <Download className="size-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
              {assetFolder && (
                <p className="text-xs text-muted">
                  Put the images in a{' '}
                  <code className="rounded bg-wash px-1 py-0.5 font-mono">{assetFolder}</code>{' '}
                  folder next to{' '}
                  <code className="rounded bg-wash px-1 py-0.5 font-mono">README.md</code> so the
                  relative links resolve on GitHub.
                </p>
              )}
            </section>
          )}

          <section className="space-y-2">
            <h3 className="pf-label">README.md</h3>
            <pre className="pf-scroll max-h-56 overflow-auto rounded-lg border border-line bg-subtle p-3 font-mono text-2xs leading-relaxed text-ink">
              <code>{result.markdown}</code>
            </pre>
          </section>

          {result.warnings.length > 0 && (
            <ul className="space-y-1">
              {result.warnings.map((warning) => (
                <li key={warning} className="text-xs text-muted">
                  <span className="text-warning">Warning:</span> {warning}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Modal>
  );
}
