import { createAboutSectionSlice } from './createAboutSectionSlice'

const { slice, fetchSection } = createAboutSectionSlice(
  'aboutOurCulture',
  'ourCulture'
)

export const fetchOurCultureSection = fetchSection
export const { clearSection: clearOurCultureSection } = slice.actions
export default slice.reducer

export const selectOurCultureSection = (state) => state.aboutOurCulture.data
export const selectOurCultureEnabled = (state) => state.aboutOurCulture.enabled
export const selectOurCultureStatus = (state) => state.aboutOurCulture.status
