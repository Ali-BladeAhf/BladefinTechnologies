import { createHomeSectionSlice } from './createHomeSectionSlice'

const { slice, fetchSection } = createHomeSectionSlice(
  'homeOurServices',
  'ourServices'
)

export const fetchOurServicesSection = fetchSection
export const { clearSection: clearOurServicesSection } = slice.actions
export default slice.reducer

export const selectOurServicesSection = (state) => state.homeOurServices.data
export const selectOurServicesEnabled = (state) => state.homeOurServices.enabled
export const selectOurServicesStatus = (state) => state.homeOurServices.status
