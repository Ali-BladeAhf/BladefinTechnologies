import { createHomeSectionSlice } from './createHomeSectionSlice'

const { slice, fetchSection } = createHomeSectionSlice('homeHero', 'hero')

export const fetchHeroSection = fetchSection
export const { clearSection: clearHeroSection } = slice.actions
export default slice.reducer

export const selectHeroSection = (state) => state.homeHero.data
export const selectHeroEnabled = (state) => state.homeHero.enabled
export const selectHeroStatus = (state) => state.homeHero.status
