import { createContactSectionSlice } from './createContactSectionSlice'

const { slice, fetchSection } = createContactSectionSlice(
  'contactOffices',
  'offices'
)

export const fetchContactOfficesSection = fetchSection
export default slice.reducer

export const selectContactOfficesSection = (state) => state.contactOffices.data
export const selectContactOfficesEnabled = (state) => state.contactOffices.enabled
export const selectContactOfficesStatus = (state) => state.contactOffices.status
