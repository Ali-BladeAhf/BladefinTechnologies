import { fetchHomeMeta } from './homeMetaSlice'
import { fetchHeroSection } from './heroSlice'
import { fetchWhoWeAreSection } from './whoWeAreSlice'
import { fetchWhyChooseUsSection } from './whyChooseUsSlice'
import { fetchOurServicesSection } from './ourServicesSlice'
import { fetchPlatformsSection } from './platformsSlice'
import { fetchConsultationSection } from './consultationSlice'

/**
 * Hydrate every public home section from its own Mongo collection.
 */
export function fetchHomePage() {
  return (dispatch) =>
    Promise.all([
      dispatch(fetchHomeMeta()),
      dispatch(fetchHeroSection()),
      dispatch(fetchWhoWeAreSection()),
      dispatch(fetchWhyChooseUsSection()),
      dispatch(fetchOurServicesSection()),
      dispatch(fetchPlatformsSection()),
      dispatch(fetchConsultationSection()),
    ])
}
