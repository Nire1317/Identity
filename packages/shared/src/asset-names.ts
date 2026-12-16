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

export function isProfileForgeAsset(path: string): boolean {
  return path.startsWith(`${ASSET_DIRECTORY}/`) && path.endsWith('.svg');
}
