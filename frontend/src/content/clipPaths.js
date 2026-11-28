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
]

export const CLIP_STYLE_COUNT = CLIP_STYLE_OPTIONS.length

export const CLIP_PATHS = [
  // Style 1 — D365: rounds on top-right + both bottom corners; large TL chamfer
  [
    'polygon(',
    '64px 0,',
    'calc(100% - 20px) 0px, calc(100% - 16.87px) 0.25px, calc(100% - 13.82px) 0.98px, calc(100% - 10.92px) 2.18px, calc(100% - 8.24px) 3.82px, calc(100% - 5.86px) 5.86px, calc(100% - 3.82px) 8.24px, calc(100% - 2.18px) 10.92px, calc(100% - 0.98px) 13.82px, calc(100% - 0.25px) 16.87px, calc(100% - 0px) 20px,',
    'calc(100% - 0px) calc(100% - 20px), calc(100% - 0.25px) calc(100% - 16.87px), calc(100% - 0.98px) calc(100% - 13.82px), calc(100% - 2.18px) calc(100% - 10.92px), calc(100% - 3.82px) calc(100% - 8.24px), calc(100% - 5.86px) calc(100% - 5.86px), calc(100% - 8.24px) calc(100% - 3.82px), calc(100% - 10.92px) calc(100% - 2.18px), calc(100% - 13.82px) calc(100% - 0.98px), calc(100% - 16.87px) calc(100% - 0.25px), calc(100% - 20px) calc(100% - 0px),',
    '20px calc(100% - 0px), 16.87px calc(100% - 0.25px), 13.82px calc(100% - 0.98px), 10.92px calc(100% - 2.18px), 8.24px calc(100% - 3.82px), 5.86px calc(100% - 5.86px), 3.82px calc(100% - 8.24px), 2.18px calc(100% - 10.92px), 0.98px calc(100% - 13.82px), 0.25px calc(100% - 16.87px), 0px calc(100% - 20px),',
    '0 64px',
    ')',
  ].join(''),
  // Style 2 — Salesforce: rounds on top-left + bottom-right; large TR / BL chamfers
  [
    'polygon(',
    '0px 20px, 0.25px 16.87px, 0.98px 13.82px, 2.18px 10.92px, 3.82px 8.24px, 5.86px 5.86px, 8.24px 3.82px, 10.92px 2.18px, 13.82px 0.98px, 16.87px 0.25px, 20px 0px,',
    'calc(100% - 64px) 0, 100% 64px,',
    'calc(100% - 0px) calc(100% - 20px), calc(100% - 0.25px) calc(100% - 16.87px), calc(100% - 0.98px) calc(100% - 13.82px), calc(100% - 2.18px) calc(100% - 10.92px), calc(100% - 3.82px) calc(100% - 8.24px), calc(100% - 5.86px) calc(100% - 5.86px), calc(100% - 8.24px) calc(100% - 3.82px), calc(100% - 10.92px) calc(100% - 2.18px), calc(100% - 13.82px) calc(100% - 0.98px), calc(100% - 16.87px) calc(100% - 0.25px), calc(100% - 20px) calc(100% - 0px),',
    '64px 100%, 0 calc(100% - 64px)',
    ')',
  ].join(''),
  // Style 3 — Power + AI: rounds on top-left + bottom-left; large right chamfers
  [
    'polygon(',
    '0px 20px, 0.25px 16.87px, 0.98px 13.82px, 2.18px 10.92px, 3.82px 8.24px, 5.86px 5.86px, 8.24px 3.82px, 10.92px 2.18px, 13.82px 0.98px, 16.87px 0.25px, 20px 0px,',
    'calc(100% - 64px) 0, 100% 64px,',
    '100% calc(100% - 64px), calc(100% - 64px) 100%,',
    '20px 100%, 16.87px calc(100% - 0.25px), 13.82px calc(100% - 0.98px), 10.92px calc(100% - 2.18px), 8.24px calc(100% - 3.82px), 5.86px calc(100% - 5.86px), 3.82px calc(100% - 8.24px), 2.18px calc(100% - 10.92px), 0.98px calc(100% - 13.82px), 0.25px calc(100% - 16.87px), 0px calc(100% - 20px)',
    ')',
  ].join(''),
]

/* Second row */
export const CLIP_PATHS_ALT = [
  // Style 4 — Azure: large bottom-right chamfer only
  [
    'polygon(',
    '0px 20px, 0.25px 16.87px, 0.98px 13.82px, 2.18px 10.92px, 3.82px 8.24px, 5.86px 5.86px, 8.24px 3.82px, 10.92px 2.18px, 13.82px 0.98px, 16.87px 0.25px, 20px 0px,',
    'calc(100% - 20px) 0px, calc(100% - 16.87px) 0.25px, calc(100% - 13.82px) 0.98px, calc(100% - 10.92px) 2.18px, calc(100% - 8.24px) 3.82px, calc(100% - 5.86px) 5.86px, calc(100% - 3.82px) 8.24px, calc(100% - 2.18px) 10.92px, calc(100% - 0.98px) 13.82px, calc(100% - 0.25px) 16.87px, calc(100% - 0px) 20px,',
    '100% calc(100% - 64px), calc(100% - 64px) 100%,',
    '20px 100%, 16.87px calc(100% - 0.25px), 13.82px calc(100% - 0.98px), 10.92px calc(100% - 2.18px), 8.24px calc(100% - 3.82px), 5.86px calc(100% - 5.86px), 3.82px calc(100% - 8.24px), 2.18px calc(100% - 10.92px), 0.98px calc(100% - 13.82px), 0.25px calc(100% - 16.87px), 0px calc(100% - 20px)',
    ')',
  ].join(''),
  // Style 5 — Architect (former style 6): top-left + bottom-right chamfers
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

const ALLOWED_CLIP_STYLES = CLIP_STYLE_OPTIONS.map((option) => option.value)

/**
 * Normalize stored clipStyle to sequential 1–5.
 * Legacy value 6 (old Architect) maps to style 5.
 */
export function normalizeClipStyle(value) {
  const raw = Number(value)
  if (!Number.isFinite(raw)) return null
  if (raw === 6) return 5
  if (ALLOWED_CLIP_STYLES.includes(raw)) return raw
  return null
}

export function clipPathForIndex(index) {
  const safeIndex =
    ((Number(index) || 0) % ALL_CLIP_PATHS.length + ALL_CLIP_PATHS.length) %
    ALL_CLIP_PATHS.length
  return ALL_CLIP_PATHS[safeIndex]
}

function labelForStyle(style) {
  return (
    CLIP_STYLE_OPTIONS.find((option) => option.value === style)?.label ||
    `Clip style ${style}`
  )
}

/**
 * Resolve clip path + overlay band from a stored clipStyle (1–5),
 * falling back to list-index rotation when unset.
 */
export function resolveJobClipStyle(track, index = 0) {
  const normalized = normalizeClipStyle(track?.clipStyle)
  if (normalized != null) {
    const styleIndex = (normalized - 1) % 3
    return {
      clipStyle: normalized,
      clipPath: ALL_CLIP_PATHS[normalized - 1],
      styleIndex,
      label: labelForStyle(normalized),
    }
  }

  const fallbackStyle = ALLOWED_CLIP_STYLES[index % ALLOWED_CLIP_STYLES.length]
  return {
    clipStyle: fallbackStyle,
    clipPath: ALL_CLIP_PATHS[fallbackStyle - 1],
    styleIndex: index % 3,
    label: labelForStyle(fallbackStyle),
  }
}
