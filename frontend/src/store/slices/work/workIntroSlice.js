import { createWorkSectionSlice } from './createWorkSectionSlice'

const { slice, fetchSection } = createWorkSectionSlice('workIntro', 'intro')

export const fetchWorkIntroSection = fetchSection
export const { clearSection: clearWorkIntroSection } = slice.actions
export default slice.reducer

export const selectWorkIntroSection = (state) => state.workIntro.data
export const selectWorkIntroEnabled = (state) => state.workIntro.enabled
export const selectWorkIntroStatus = (state) => state.workIntro.status
