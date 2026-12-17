import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEVICON_PATHS, DEVICON_VERSION, TECH_CATALOG, deviconUrl, resolveTech } from './index';

const require = createRequire(import.meta.url);
const packageDir = dirname(require.resolve('devicon/package.json'));

describe('devicon logos', () => {
  it('pins URLs to the installed devicon version', () => {
    const { version } = JSON.parse(readFileSync(join(packageDir, 'package.json'), 'utf8')) as {
      version: string;
    };
    expect(DEVICON_VERSION).toBe(version);
    expect(deviconUrl('react/react-original')).toBe(
      `https://cdn.jsdelivr.net/npm/devicon@${version}/icons/react/react-original.svg`,
    );
  });

  it('points every mapping at a real SVG for a catalog technology', () => {
    const names = new Set(TECH_CATALOG.map((entry) => entry.name));
    for (const [name, path] of Object.entries(DEVICON_PATHS)) {
      expect(names.has(name), `${name} is not in the catalog`).toBe(true);
      expect(existsSync(join(packageDir, 'icons', `${path}.svg`)), `${name}: ${path}`).toBe(true);
    }
  });

  it('resolves aliases to the same logo', () => {
    expect(resolveTech('reactjs').devicon).toBe('react/react-original-wordmark');
    expect(resolveTech('rn').devicon).toBe('react/react-original');
    expect(resolveTech('Some Unknown Tool').devicon).toBeNull();
  });
});
