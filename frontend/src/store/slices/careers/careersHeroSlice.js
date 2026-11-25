import { createCareersSectionSlice } from './createCareersSectionSlice'

const { slice, fetchSection } = createCareersSectionSlice('careersHero', 'hero')

export const fetchCareersHeroSection = fetchSection
export default slice.reducer

export const selectCareersHeroSection = (state) => state.careersHero.data
export const selectCareersHeroEnabled = (state) => state.careersHero.enabled
export const selectCareersHeroStatus = (state) => state.careersHero.status
