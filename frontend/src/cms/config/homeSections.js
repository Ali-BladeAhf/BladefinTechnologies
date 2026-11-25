/**
 * Home page sections stored in separate Mongo collections.
 * CMS edits them on one Home dashboard page (tab UI).
 */
export const HOME_CMS_SECTIONS = [
  { id: 'hero', label: 'Hero' },
  { id: 'whoWeAre', label: 'Who We Are' },
  { id: 'whyChooseUs', label: 'Why Choose Us' },
  { id: 'ourServices', label: 'Our Services' },
  { id: 'platforms', label: 'Platforms / Expertise' },
  { id: 'consultation', label: 'Consultation CTA' },
]

export function getHomeSectionById(id) {
  return HOME_CMS_SECTIONS.find((s) => s.id === id) || null
}
