/**
 * Home page sections each live in their own MongoDB collection.
 * Compass will show: home_meta, home_hero, home_who_we_are, …
 */
export const HOME_SECTION_KEYS = [
  'hero',
  'whoWeAre',
  'whyChooseUs',
  'ourServices',
  'platforms',
  'consultation',
]

export const HOME_COLLECTIONS = {
  meta: 'home_meta',
  hero: 'home_hero',
  whoWeAre: 'home_who_we_are',
  whyChooseUs: 'home_why_choose_us',
  ourServices: 'home_our_services',
  platforms: 'home_platforms',
  consultation: 'home_consultation',
}

export function isHomeSectionKey(key) {
  return HOME_SECTION_KEYS.includes(key)
}
