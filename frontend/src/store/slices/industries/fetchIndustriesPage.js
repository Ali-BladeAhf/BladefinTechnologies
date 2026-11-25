import { fetchIndustriesMeta } from './industriesMetaSlice'
import { fetchIndustriesHeroSection } from './industriesHeroSlice'
import { fetchIndustriesServeSection } from './industriesServeSlice'

export function fetchIndustriesPage() {
  return (dispatch) =>
    Promise.all([
      dispatch(fetchIndustriesMeta()),
      dispatch(fetchIndustriesHeroSection()),
      dispatch(fetchIndustriesServeSection()),
    ])
}
