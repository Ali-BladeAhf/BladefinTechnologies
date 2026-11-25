import { createHomeSectionSlice } from './createHomeSectionSlice'

const { slice, fetchSection } = createHomeSectionSlice(
  'homeWhyChooseUs',
  'whyChooseUs'
)

export const fetchWhyChooseUsSection = fetchSection
export const { clearSection: clearWhyChooseUsSection } = slice.actions
export default slice.reducer

export const selectWhyChooseUsSection = (state) => state.homeWhyChooseUs.data
export const selectWhyChooseUsEnabled = (state) => state.homeWhyChooseUs.enabled
export const selectWhyChooseUsStatus = (state) => state.homeWhyChooseUs.status
