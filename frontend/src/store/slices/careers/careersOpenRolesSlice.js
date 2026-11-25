import { createCareersSectionSlice } from './createCareersSectionSlice'

const { slice, fetchSection } = createCareersSectionSlice(
  'careersOpenRoles',
  'openRoles'
)

export const fetchCareersOpenRolesSection = fetchSection
export default slice.reducer

export const selectCareersOpenRolesSection = (state) => state.careersOpenRoles.data
export const selectCareersOpenRolesEnabled = (state) =>
  state.careersOpenRoles.enabled
export const selectCareersOpenRolesStatus = (state) =>
  state.careersOpenRoles.status
