/** Asset filenames are shared so the renderer and the publisher agree on paths. */

export const ASSET_DIRECTORY = 'profileforge';

function safeFragment(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 'section';
}

export function heroAssetFilename(sectionId: string): string {
  return `${ASSET_DIRECTORY}/hero-${safeFragment(sectionId)}.svg`;
}

export function typingAssetFilename(sectionId: string): string {
  return `${ASSET_DIRECTORY}/typing-${safeFragment(sectionId)}.svg`;
}

export function footerAssetFilename(): string {
  return `${ASSET_DIRECTORY}/divider.svg`;
}

/** One image of logo tiles per technology group, so publishing writes one file per group. */
export function techStackAssetFilename(sectionId: string, groupIndex: number): string {
  return `${ASSET_DIRECTORY}/stack-${safeFragment(sectionId)}-${Math.max(0, Math.trunc(groupIndex))}.svg`;
}

/** Tile geometry shared by the SVG generator and the `<img width>` the renderer writes. */
export const TECH_TILE_LAYOUT = { tile: 52, gap: 10, perLine: 12 } as const;

export function techStackImageSize(count: number): { width: number; height: number } {
  const { tile, gap, perLine } = TECH_TILE_LAYOUT;
  const columns = Math.max(1, Math.min(count, perLine));
  const rows = Math.max(1, Math.ceil(count / perLine));
  return { width: columns * tile + (columns - 1) * gap, height: rows * tile + (rows - 1) * gap };
}

export function isProfileForgeAsset(path: string): boolean {
  return path.startsWith(`${ASSET_DIRECTORY}/`) && path.endsWith('.svg');
}
