import { fetchWorkMeta } from './workMetaSlice'
import { fetchWorkHeroSection } from './workHeroSlice'
import { fetchWorkIntroSection } from './workIntroSlice'
import { fetchWorkEngagementsSection } from './workEngagementsSlice'
import { fetchWorkTestimonialsSection } from './workTestimonialsSlice'
import { fetchWorkCtaSection } from './workCtaSlice'

export function fetchWorkPage() {
  return (dispatch) =>
    Promise.all([
      dispatch(fetchWorkMeta()),
      dispatch(fetchWorkHeroSection()),
      dispatch(fetchWorkIntroSection()),
      dispatch(fetchWorkEngagementsSection()),
      dispatch(fetchWorkTestimonialsSection()),
      dispatch(fetchWorkCtaSection()),
    ])
}
