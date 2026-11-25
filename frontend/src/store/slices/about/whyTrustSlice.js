import { createAboutSectionSlice } from './createAboutSectionSlice'

const { slice, fetchSection } = createAboutSectionSlice('aboutWhyTrust', 'whyTrust')

export const fetchWhyTrustSection = fetchSection
export const { clearSection: clearWhyTrustSection } = slice.actions
export default slice.reducer

export const selectWhyTrustSection = (state) => state.aboutWhyTrust.data
export const selectWhyTrustEnabled = (state) => state.aboutWhyTrust.enabled
export const selectWhyTrustStatus = (state) => state.aboutWhyTrust.status
