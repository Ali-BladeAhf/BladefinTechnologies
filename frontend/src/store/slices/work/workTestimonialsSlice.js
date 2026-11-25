import { createWorkSectionSlice } from './createWorkSectionSlice'

const { slice, fetchSection } = createWorkSectionSlice(
  'workTestimonials',
  'testimonials'
)

export const fetchWorkTestimonialsSection = fetchSection
export const { clearSection: clearWorkTestimonialsSection } = slice.actions
export default slice.reducer

export const selectWorkTestimonialsSection = (state) =>
  state.workTestimonials.data
export const selectWorkTestimonialsEnabled = (state) =>
  state.workTestimonials.enabled
export const selectWorkTestimonialsStatus = (state) =>
  state.workTestimonials.status
