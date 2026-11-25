import { createHomeSectionSlice } from './createHomeSectionSlice'

const { slice, fetchSection } = createHomeSectionSlice(
  'homeConsultation',
  'consultation'
)

export const fetchConsultationSection = fetchSection
export const { clearSection: clearConsultationSection } = slice.actions
export default slice.reducer

export const selectConsultationSection = (state) => state.homeConsultation.data
export const selectConsultationEnabled = (state) => state.homeConsultation.enabled
export const selectConsultationStatus = (state) => state.homeConsultation.status
