/**
 * About page sections each live in their own MongoDB collection.
 * Compass will show: about_meta, about_hero, about_why_trust, …
 */
export const ABOUT_SECTION_KEYS = [
  'hero',
  'whyTrust',
  'whatGuidesUs',
  'ourCulture',
]

export const ABOUT_COLLECTIONS = {
  meta: 'about_meta',
  hero: 'about_hero',
  whyTrust: 'about_why_trust',
  whatGuidesUs: 'about_what_guides_us',
  ourCulture: 'about_our_culture',
}

export function isAboutSectionKey(key) {
  return ABOUT_SECTION_KEYS.includes(key)
}
