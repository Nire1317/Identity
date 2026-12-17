import { TECH_TILE_LAYOUT, techStackImageSize, type ResolvedTech } from '@profileforge/shared';
import { escapeXml } from './svg';
import { TECH_ICON_SVGS } from './tech-icons.generated';

export type IconMode = 'dark' | 'light';

/** Tile colours chosen to sit well on GitHub's own dark and light page backgrounds. */
const TILE = {
  dark: { fill: '#1C2230', stroke: '#FFFFFF', strokeOpacity: 0.08 },
  light: { fill: '#F4F6F8', stroke: '#0F172A', strokeOpacity: 0.08 },
} as const;

export function hasTechIcon(id: string | null | undefined): id is string {
  return Boolean(id && Object.prototype.hasOwnProperty.call(TECH_ICON_SVGS, id));
}

/** The raw logo SVG for a theme mode, or null when the icon is not bundled. */
export function techIconSvg(id: string, mode: IconMode): string | null {
  if (!hasTechIcon(id)) return null;
  const icon = TECH_ICON_SVGS[id]!;
  return mode === 'dark' ? (icon.dark ?? icon.light) : icon.light;
}

/**
 * Every icon reuses short ids such as "a" for its clip paths. Several icons in one document
 * would then point at each other's definitions, so each one gets its own prefix.
 */
export function scopeSvgIds(svg: string, prefix: string): string {
  return svg
    .replace(/\sid="([^"]+)"/g, (_, id: string) => ` id="${prefix}${id}"`)
    .replace(/url\(#([^)]+)\)/g, (_, id: string) => `url(#${prefix}${id})`)
    .replace(/((?:xlink:)?href)="#([^"]+)"/g, (_, attr: string, id: string) => `${attr}="#${prefix}${id}"`);
}

function placeIcon(svg: string, x: number, y: number, size: number, prefix: string): string {
  const scoped = scopeSvgIds(svg, prefix);
  const open = /^<svg\b([^>]*)>/.exec(scoped);
  if (!open) return '';
  const viewBox = /viewBox="([^"]+)"/.exec(open[1] ?? '')?.[1] ?? '0 0 100 100';
  const body = scoped.slice(open[0].length, scoped.lastIndexOf('</svg>'));
  return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="${escapeXml(viewBox)}" fill="none">${body}</svg>`;
}

/** A grid of rounded tiles, one real logo per technology. Unbundled icons are skipped. */
export function techStackSvg(techs: ResolvedTech[], mode: IconMode): string {
  const { tile, gap, perLine } = TECH_TILE_LAYOUT;
  const drawable = techs.filter((tech) => hasTechIcon(tech.icon));
  const { width, height } = techStackImageSize(drawable.length);
  const colors = TILE[mode];
  const logo = Math.round(tile * 0.68);
  const inset = (tile - logo) / 2;

  const tiles = drawable
    .map((tech, index) => {
      const row = Math.floor(index / perLine);
      // A shorter last row is centred under the full rows above it.
      const inRow = Math.min(perLine, drawable.length - row * perLine);
      const rowOffset = (width - (inRow * tile + (inRow - 1) * gap)) / 2;
      const x = rowOffset + (index % perLine) * (tile + gap);
      const y = row * (tile + gap);
      const svg = techIconSvg(tech.icon!, mode)!;
      return `<g>
    <title>${escapeXml(tech.name)}</title>
    <rect x="${x + 0.5}" y="${y + 0.5}" width="${tile - 1}" height="${tile - 1}" rx="12" fill="${colors.fill}" stroke="${colors.stroke}" stroke-opacity="${colors.strokeOpacity}"/>
    ${placeIcon(svg, x + inset, y + inset, logo, `t${index}-`)}
  </g>`;
    })
    .join('\n  ');

  const label = drawable.map((tech) => tech.name).join(', ');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(label)}">
  ${tiles}
</svg>
`;
}
