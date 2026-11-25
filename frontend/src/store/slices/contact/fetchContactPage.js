import { fetchContactMeta } from './contactMetaSlice'
import { fetchContactHeroSection } from './contactHeroSlice'
import { fetchContactOfficesSection } from './contactOfficesSlice'
import { fetchContactDetailsSection } from './contactDetailsSlice'

export function fetchContactPage() {
  return (dispatch) =>
    Promise.all([
      dispatch(fetchContactMeta()),
      dispatch(fetchContactHeroSection()),
      dispatch(fetchContactOfficesSection()),
      dispatch(fetchContactDetailsSection()),
    ])
}
