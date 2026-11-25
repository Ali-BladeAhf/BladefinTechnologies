import { createHomeSectionSlice } from './createHomeSectionSlice'

const { slice, fetchSection } = createHomeSectionSlice('homeWhoWeAre', 'whoWeAre')

export const fetchWhoWeAreSection = fetchSection
export const { clearSection: clearWhoWeAreSection } = slice.actions
export default slice.reducer

export const selectWhoWeAreSection = (state) => state.homeWhoWeAre.data
export const selectWhoWeAreEnabled = (state) => state.homeWhoWeAre.enabled
export const selectWhoWeAreStatus = (state) => state.homeWhoWeAre.status
