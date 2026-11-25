/**
 * Contact page sections each live in their own MongoDB collection.
 */
export const CONTACT_SECTION_KEYS = ['hero', 'offices', 'details']

export const CONTACT_COLLECTIONS = {
  meta: 'contact_meta',
  hero: 'contact_hero',
  offices: 'contact_offices',
  details: 'contact_details',
}

export function isContactSectionKey(key) {
  return CONTACT_SECTION_KEYS.includes(key)
}
