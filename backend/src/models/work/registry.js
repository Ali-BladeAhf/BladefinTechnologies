/**
 * Work page sections each live in their own MongoDB collection.
 */
export const WORK_SECTION_KEYS = [
  'hero',
  'intro',
  'engagements',
  'testimonials',
  'cta',
]

export const WORK_COLLECTIONS = {
  meta: 'work_meta',
  hero: 'work_hero',
  intro: 'work_intro',
  engagements: 'work_engagements',
  testimonials: 'work_testimonials',
  cta: 'work_cta',
}

export function isWorkSectionKey(key) {
  return WORK_SECTION_KEYS.includes(key)
}
