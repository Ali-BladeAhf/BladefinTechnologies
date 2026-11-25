import { createHomeSectionSlice } from './createHomeSectionSlice'

const { slice, fetchSection } = createHomeSectionSlice('homePlatforms', 'platforms')

export const fetchPlatformsSection = fetchSection
export const { clearSection: clearPlatformsSection } = slice.actions
export default slice.reducer

export const selectPlatformsSection = (state) => state.homePlatforms.data
export const selectPlatformsEnabled = (state) => state.homePlatforms.enabled
export const selectPlatformsStatus = (state) => state.homePlatforms.status
