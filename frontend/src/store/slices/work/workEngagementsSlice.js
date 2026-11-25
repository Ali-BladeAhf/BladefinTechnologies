import { createWorkSectionSlice } from './createWorkSectionSlice'

const { slice, fetchSection } = createWorkSectionSlice(
  'workEngagements',
  'engagements'
)

export const fetchWorkEngagementsSection = fetchSection
export const { clearSection: clearWorkEngagementsSection } = slice.actions
export default slice.reducer

export const selectWorkEngagementsSection = (state) => state.workEngagements.data
export const selectWorkEngagementsEnabled = (state) =>
  state.workEngagements.enabled
export const selectWorkEngagementsStatus = (state) => state.workEngagements.status
