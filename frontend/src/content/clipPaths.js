/**
 * Shared card/image clip-path polygons used by Careers roles cards
 * and service overview media. Keep in sync — do not fork per feature.
 */

/** Selectable Careers card clip styles (CMS Open Roles + public page). */
export const CLIP_STYLE_OPTIONS = [
  { value: 1, label: 'Clip style 1' },
  { value: 2, label: 'Clip style 2' },
  { value: 3, label: 'Clip style 3' },
  { value: 4, label: 'Clip style 4' },
  { value: 5, label: 'Clip style 5' },
  { value: 6, label: 'Clip style 6' },
]

export const CLIP_PATHS = [
  // D365: rounds on top-right + both bottom corners; large TL chamfer
  [
    'polygon(',
    '64px 0,',
    'calc(100% - 20px) 0px, calc(100% - 16.87px) 0.25px, calc(100% - 13.82px) 0.98px, calc(100% - 10.92px) 2.18px, calc(100% - 8.24px) 3.82px, calc(100% - 5.86px) 5.86px, calc(100% - 3.82px) 8.24px, calc(100% - 2.18px) 10.92px, calc(100% - 0.98px) 13.82px, calc(100% - 0.25px) 16.87px, calc(100% - 0px) 20px,',
    'calc(100% - 0px) calc(100% - 20px), calc(100% - 0.25px) calc(100% - 16.87px), calc(100% - 0.98px) calc(100% - 13.82px), calc(100% - 2.18px) calc(100% - 10.92px), calc(100% - 3.82px) calc(100% - 8.24px), calc(100% - 5.86px) calc(100% - 5.86px), calc(100% - 8.24px) calc(100% - 3.82px), calc(100% - 10.92px) calc(100% - 2.18px), calc(100% - 13.82px) calc(100% - 0.98px), calc(100% - 16.87px) calc(100% - 0.25px), calc(100% - 20px) calc(100% - 0px),',
    '20px calc(100% - 0px), 16.87px calc(100% - 0.25px), 13.82px calc(100% - 0.98px), 10.92px calc(100% - 2.18px), 8.24px calc(100% - 3.82px), 5.86px calc(100% - 5.86px), 3.82px calc(100% - 8.24px), 2.18px calc(100% - 10.92px), 0.98px calc(100% - 13.82px), 0.25px calc(100% - 16.87px), 0px calc(100% - 20px),',
    '0 64px',
    ')',
  ].join(''),
  // Salesforce: rounds on top-left + bottom-right; large TR / BL chamfers
  [
    'polygon(',
    '0px 20px, 0.25px 16.87px, 0.98px 13.82px, 2.18px 10.92px, 3.82px 8.24px, 5.86px 5.86px, 8.24px 3.82px, 10.92px 2.18px, 13.82px 0.98px, 16.87px 0.25px, 20px 0px,',
    'calc(100% - 64px) 0, 100% 64px,',
    'calc(100% - 0px) calc(100% - 20px), calc(100% - 0.25px) calc(100% - 16.87px), calc(100% - 0.98px) calc(100% - 13.82px), calc(100% - 2.18px) calc(100% - 10.92px), calc(100% - 3.82px) calc(100% - 8.24px), calc(100% - 5.86px) calc(100% - 5.86px), calc(100% - 8.24px) calc(100% - 3.82px), calc(100% - 10.92px) calc(100% - 2.18px), calc(100% - 13.82px) calc(100% - 0.98px), calc(100% - 16.87px) calc(100% - 0.25px), calc(100% - 20px) calc(100% - 0px),',
    '64px 100%, 0 calc(100% - 64px)',
    ')',
  ].join(''),
  // Power + AI: rounds on top-left + bottom-left; large right chamfers
  [
    'polygon(',
    '0px 20px, 0.25px 16.87px, 0.98px 13.82px, 2.18px 10.92px, 3.82px 8.24px, 5.86px 5.86px, 8.24px 3.82px, 10.92px 2.18px, 13.82px 0.98px, 16.87px 0.25px, 20px 0px,',
    'calc(100% - 64px) 0, 100% 64px,',
    '100% calc(100% - 64px), calc(100% - 64px) 100%,',
    '20px 100%, 16.87px calc(100% - 0.25px), 13.82px calc(100% - 0.98px), 10.92px calc(100% - 2.18px), 8.24px calc(100% - 3.82px), 5.86px calc(100% - 5.86px), 3.82px calc(100% - 8.24px), 2.18px calc(100% - 10.92px), 0.98px calc(100% - 13.82px), 0.25px calc(100% - 16.87px), 0px calc(100% - 20px)',
    ')',
  ].join(''),
]

/* Second row — distinct from top-row chamfers */
export const CLIP_PATHS_ALT = [
  // Azure: large bottom-right chamfer only
  [
    'polygon(',
    '0px 20px, 0.25px 16.87px, 0.98px 13.82px, 2.18px 10.92px, 3.82px 8.24px, 5.86px 5.86px, 8.24px 3.82px, 10.92px 2.18px, 13.82px 0.98px, 16.87px 0.25px, 20px 0px,',
    'calc(100% - 20px) 0px, calc(100% - 16.87px) 0.25px, calc(100% - 13.82px) 0.98px, calc(100% - 10.92px) 2.18px, calc(100% - 8.24px) 3.82px, calc(100% - 5.86px) 5.86px, calc(100% - 3.82px) 8.24px, calc(100% - 2.18px) 10.92px, calc(100% - 0.98px) 13.82px, calc(100% - 0.25px) 16.87px, calc(100% - 0px) 20px,',
    '100% calc(100% - 64px), calc(100% - 64px) 100%,',
    '20px 100%, 16.87px calc(100% - 0.25px), 13.82px calc(100% - 0.98px), 10.92px calc(100% - 2.18px), 8.24px calc(100% - 3.82px), 5.86px calc(100% - 5.86px), 3.82px calc(100% - 8.24px), 2.18px calc(100% - 10.92px), 0.98px calc(100% - 13.82px), 0.25px calc(100% - 16.87px), 0px calc(100% - 20px)',
    ')',
  ].join(''),
  // CRM: large bottom-left chamfer only
  [
    'polygon(',
    '0px 20px, 0.25px 16.87px, 0.98px 13.82px, 2.18px 10.92px, 3.82px 8.24px, 5.86px 5.86px, 8.24px 3.82px, 10.92px 2.18px, 13.82px 0.98px, 16.87px 0.25px, 20px 0px,',
    'calc(100% - 20px) 0px, calc(100% - 16.87px) 0.25px, calc(100% - 13.82px) 0.98px, calc(100% - 10.92px) 2.18px, calc(100% - 8.24px) 3.82px, calc(100% - 5.86px) 5.86px, calc(100% - 3.82px) 8.24px, calc(100% - 2.18px) 10.92px, calc(100% - 0.98px) 13.82px, calc(100% - 0.25px) 16.87px, calc(100% - 0px) 20px,',
    'calc(100% - 0px) calc(100% - 20px), calc(100% - 0.25px) calc(100% - 16.87px), calc(100% - 0.98px) calc(100% - 13.82px), calc(100% - 2.18px) calc(100% - 10.92px), calc(100% - 3.82px) calc(100% - 8.24px), calc(100% - 5.86px) calc(100% - 5.86px), calc(100% - 8.24px) calc(100% - 3.82px), calc(100% - 10.92px) calc(100% - 2.18px), calc(100% - 13.82px) calc(100% - 0.98px), calc(100% - 16.87px) calc(100% - 0.25px), calc(100% - 20px) calc(100% - 0px),',
    '64px 100%, 0 calc(100% - 64px)',
    ')',
  ].join(''),
  // Architect: top-left + bottom-right chamfers; other corners rounded
  [
    'polygon(',
    '64px 0,',
    'calc(100% - 20px) 0px, calc(100% - 16.87px) 0.25px, calc(100% - 13.82px) 0.98px, calc(100% - 10.92px) 2.18px, calc(100% - 8.24px) 3.82px, calc(100% - 5.86px) 5.86px, calc(100% - 3.82px) 8.24px, calc(100% - 2.18px) 10.92px, calc(100% - 0.98px) 13.82px, calc(100% - 0.25px) 16.87px, calc(100% - 0px) 20px,',
    '100% calc(100% - 64px), calc(100% - 64px) 100%,',
    '20px calc(100% - 0px), 16.87px calc(100% - 0.25px), 13.82px calc(100% - 0.98px), 10.92px calc(100% - 2.18px), 8.24px calc(100% - 3.82px), 5.86px calc(100% - 5.86px), 3.82px calc(100% - 8.24px), 2.18px calc(100% - 10.92px), 0.98px calc(100% - 13.82px), 0.25px calc(100% - 16.87px), 0px calc(100% - 20px),',
    '0 64px',
    ')',
  ].join(''),
]

const ALL_CLIP_PATHS = [...CLIP_PATHS, ...CLIP_PATHS_ALT]

export function clipPathForIndex(index) {
  const styleIndex = index % 3
  return index < 3 ? CLIP_PATHS[styleIndex] : CLIP_PATHS_ALT[styleIndex]
}

/**
 * Resolve clip path + overlay band from a stored clipStyle (1–6),
 * falling back to list-index rotation when unset.
 */
export function resolveJobClipStyle(track, index = 0) {
  const raw = Number(track?.clipStyle)
  if (Number.isFinite(raw) && raw >= 1 && raw <= ALL_CLIP_PATHS.length) {
    const styleIndex = (raw - 1) % 3
    return {
      clipStyle: raw,
      clipPath: ALL_CLIP_PATHS[raw - 1],
      styleIndex,
      label: CLIP_STYLE_OPTIONS[raw - 1]?.label || `Clip style ${raw}`,
    }
  }

  const fallbackStyle = (index % ALL_CLIP_PATHS.length) + 1
  return {
    clipStyle: fallbackStyle,
    clipPath: clipPathForIndex(index),
    styleIndex: index % 3,
    label: CLIP_STYLE_OPTIONS[fallbackStyle - 1]?.label || `Clip style ${fallbackStyle}`,
  }
}
