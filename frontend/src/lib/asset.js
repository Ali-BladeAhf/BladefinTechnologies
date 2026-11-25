/**
 * Normalize Next.js static image imports and plain URL strings to a usable src.
 * Next returns `{ src, width, height, ... }`; Vite returned a string URL.
 */
export function assetSrc(asset) {
  if (!asset) return ''
  if (typeof asset === 'string') return asset
  return asset.src || ''
}
