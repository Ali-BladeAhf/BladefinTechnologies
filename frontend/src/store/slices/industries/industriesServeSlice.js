import { createIndustriesSectionSlice } from './createIndustriesSectionSlice'

const { slice, fetchSection } = createIndustriesSectionSlice(
  'industriesServe',
  'serve'
)

export const fetchIndustriesServeSection = fetchSection
export const { clearSection: clearIndustriesServeSection } = slice.actions
export default slice.reducer

export const selectIndustriesServeSection = (state) => state.industriesServe.data
export const selectIndustriesServeEnabled = (state) => state.industriesServe.enabled
export const selectIndustriesServeStatus = (state) => state.industriesServe.status
