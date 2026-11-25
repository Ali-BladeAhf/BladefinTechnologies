import { createContactSectionSlice } from './createContactSectionSlice'

const { slice, fetchSection } = createContactSectionSlice('contactHero', 'hero')

export const fetchContactHeroSection = fetchSection
export default slice.reducer

export const selectContactHeroSection = (state) => state.contactHero.data
export const selectContactHeroEnabled = (state) => state.contactHero.enabled
export const selectContactHeroStatus = (state) => state.contactHero.status
