import { fetchCareersMeta } from './careersMetaSlice'
import { fetchCareersHeroSection } from './careersHeroSlice'
import { fetchCareersOpenRolesSection } from './careersOpenRolesSlice'

export function fetchCareersPage() {
  return (dispatch) =>
    Promise.all([
      dispatch(fetchCareersMeta()),
      dispatch(fetchCareersHeroSection()),
      dispatch(fetchCareersOpenRolesSection()),
    ])
}
