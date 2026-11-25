/**
 * Industries page sections each live in their own MongoDB collection.
 */
export const INDUSTRIES_SECTION_KEYS = ['hero', 'serve']

export const INDUSTRIES_COLLECTIONS = {
  meta: 'industries_meta',
  hero: 'industries_hero',
  serve: 'industries_serve',
}

export function isIndustriesSectionKey(key) {
  return INDUSTRIES_SECTION_KEYS.includes(key)
}
