import { createWorkSectionSlice } from './createWorkSectionSlice'

const { slice, fetchSection } = createWorkSectionSlice('workHero', 'hero')

export const fetchWorkHeroSection = fetchSection
export const { clearSection: clearWorkHeroSection } = slice.actions
export default slice.reducer

export const selectWorkHeroSection = (state) => state.workHero.data
export const selectWorkHeroEnabled = (state) => state.workHero.enabled
export const selectWorkHeroStatus = (state) => state.workHero.status
