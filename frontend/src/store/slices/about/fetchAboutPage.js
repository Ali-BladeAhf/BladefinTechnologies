import { fetchAboutMeta } from './aboutMetaSlice'
import { fetchAboutHeroSection } from './aboutHeroSlice'
import { fetchWhyTrustSection } from './whyTrustSlice'
import { fetchWhatGuidesUsSection } from './whatGuidesUsSlice'
import { fetchOurCultureSection } from './ourCultureSlice'

/**
 * Hydrate every public about section from its own Mongo collection.
 */
export function fetchAboutPage() {
  return (dispatch) =>
    Promise.all([
      dispatch(fetchAboutMeta()),
      dispatch(fetchAboutHeroSection()),
      dispatch(fetchWhyTrustSection()),
      dispatch(fetchWhatGuidesUsSection()),
      dispatch(fetchOurCultureSection()),
    ])
}
