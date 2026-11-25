import { createAboutSectionSlice } from './createAboutSectionSlice'

const { slice, fetchSection } = createAboutSectionSlice(
  'aboutWhatGuidesUs',
  'whatGuidesUs'
)

export const fetchWhatGuidesUsSection = fetchSection
export const { clearSection: clearWhatGuidesUsSection } = slice.actions
export default slice.reducer

export const selectWhatGuidesUsSection = (state) => state.aboutWhatGuidesUs.data
export const selectWhatGuidesUsEnabled = (state) => state.aboutWhatGuidesUs.enabled
export const selectWhatGuidesUsStatus = (state) => state.aboutWhatGuidesUs.status
