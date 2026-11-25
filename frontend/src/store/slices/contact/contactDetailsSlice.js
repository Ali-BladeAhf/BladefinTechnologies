import { createContactSectionSlice } from './createContactSectionSlice'

const { slice, fetchSection } = createContactSectionSlice(
  'contactDetails',
  'details'
)

export const fetchContactDetailsSection = fetchSection
export default slice.reducer

export const selectContactDetailsSection = (state) => state.contactDetails.data
export const selectContactDetailsEnabled = (state) => state.contactDetails.enabled
export const selectContactDetailsStatus = (state) => state.contactDetails.status
