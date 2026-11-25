import { createWorkSectionSlice } from './createWorkSectionSlice'

const { slice, fetchSection } = createWorkSectionSlice('workCta', 'cta')

export const fetchWorkCtaSection = fetchSection
export const { clearSection: clearWorkCtaSection } = slice.actions
export default slice.reducer

export const selectWorkCtaSection = (state) => state.workCta.data
export const selectWorkCtaEnabled = (state) => state.workCta.enabled
export const selectWorkCtaStatus = (state) => state.workCta.status
