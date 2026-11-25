/**
 * Careers page sections each live in their own MongoDB collection.
 */
export const CAREERS_SECTION_KEYS = ['hero', 'openRoles']

export const CAREERS_COLLECTIONS = {
  meta: 'careers_meta',
  hero: 'careers_hero',
  openRoles: 'careers_open_roles',
}

export function isCareersSectionKey(key) {
  return CAREERS_SECTION_KEYS.includes(key)
}
