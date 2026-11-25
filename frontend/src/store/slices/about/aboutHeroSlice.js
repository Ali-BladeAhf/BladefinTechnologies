import { createAboutSectionSlice } from './createAboutSectionSlice'

const { slice, fetchSection } = createAboutSectionSlice('aboutHero', 'hero')

export const fetchAboutHeroSection = fetchSection
export const { clearSection: clearAboutHeroSection } = slice.actions
export default slice.reducer

export const selectAboutHeroSection = (state) => state.aboutHero.data
export const selectAboutHeroEnabled = (state) => state.aboutHero.enabled
export const selectAboutHeroStatus = (state) => state.aboutHero.status
