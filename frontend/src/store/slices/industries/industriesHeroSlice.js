import { createIndustriesSectionSlice } from './createIndustriesSectionSlice'

const { slice, fetchSection } = createIndustriesSectionSlice(
  'industriesHero',
  'hero'
)

export const fetchIndustriesHeroSection = fetchSection
export const { clearSection: clearIndustriesHeroSection } = slice.actions
export default slice.reducer

export const selectIndustriesHeroSection = (state) => state.industriesHero.data
export const selectIndustriesHeroEnabled = (state) => state.industriesHero.enabled
export const selectIndustriesHeroStatus = (state) => state.industriesHero.status
