'use client'

import { useEffect, useMemo } from 'react'
import { useRetryPublicFetch } from '../store/useRetryPublicFetch'
import { fetchWorkPage } from '../store/slices/work/fetchWorkPage'
import Navbar from '../components/Navbar'
import WorkHero from '../components/WorkHero'
import WorkIntro from '../components/WorkIntro'
import WorkEngagements from '../components/WorkEngagements'
import WorkTestimonials from '../components/WorkTestimonials'
import WorkCTA from '../components/WorkCTA'
import { AppParticlesProvider } from '../components/ParticlesBackground'
import { useAppSelector } from '../store/hooks'
import {
  selectWorkMetaStatus,
  selectWorkOrder,
  selectWorkSeo,
} from '../store/slices/work/workMetaSlice'
import { selectWorkHeroEnabled } from '../store/slices/work/workHeroSlice'
import { selectWorkIntroEnabled } from '../store/slices/work/workIntroSlice'
import { selectWorkEngagementsEnabled } from '../store/slices/work/workEngagementsSlice'
import { selectWorkTestimonialsEnabled } from '../store/slices/work/workTestimonialsSlice'
import { selectWorkCtaEnabled } from '../store/slices/work/workCtaSlice'

const SECTION_COMPONENTS = {
  hero: WorkHero,
  intro: WorkIntro,
  engagements: WorkEngagements,
  testimonials: WorkTestimonials,
  cta: WorkCTA,
}

export default function Work() {
  const order = useAppSelector(selectWorkOrder)
  const status = useAppSelector(selectWorkMetaStatus)
  const workSeo = useAppSelector(selectWorkSeo) || {}
  const heroEnabled = useAppSelector(selectWorkHeroEnabled)
  const introEnabled = useAppSelector(selectWorkIntroEnabled)
  const engagementsEnabled = useAppSelector(selectWorkEngagementsEnabled)
  const testimonialsEnabled = useAppSelector(selectWorkTestimonialsEnabled)
  const ctaEnabled = useAppSelector(selectWorkCtaEnabled)
  useRetryPublicFetch(status, fetchWorkPage)

  const sections = useMemo(() => {
    if (status !== 'succeeded') return []
    const enabledMap = {
      hero: heroEnabled,
      intro: introEnabled,
      engagements: engagementsEnabled,
      testimonials: testimonialsEnabled,
      cta: ctaEnabled,
    }
    return order
      .map((sectionId) => {
        const Component = SECTION_COMPONENTS[sectionId]
        if (!Component || !enabledMap[sectionId]) return null
        return { sectionId, Component }
      })
      .filter(Boolean)
  }, [
    status,
    order,
    heroEnabled,
    introEnabled,
    engagementsEnabled,
    testimonialsEnabled,
    ctaEnabled,
  ])

  useEffect(() => {
    if (!workSeo.title) return undefined

    const previousTitle = document.title
    document.title = workSeo.title

    let meta = document.querySelector('meta[name="description"]')
    const createdMeta = !meta
    if (!meta) {
      meta = document.createElement('meta')
      meta.setAttribute('name', 'description')
      document.head.appendChild(meta)
    }
    const previousDescription = meta.getAttribute('content')
    if (workSeo.description) {
      meta.setAttribute('content', workSeo.description)
    }

    return () => {
      document.title = previousTitle
      if (createdMeta) {
        meta.remove()
      } else if (previousDescription != null) {
        meta.setAttribute('content', previousDescription)
      } else {
        meta.removeAttribute('content')
      }
    }
  }, [workSeo.title, workSeo.description])

  return (
    <AppParticlesProvider>
      <div className="home-page work-page" aria-busy={status !== 'succeeded' && status !== 'failed'}>
        <Navbar />
        {sections.map(({ sectionId, Component }) => (
          <div key={sectionId} className="work-page__section">
            <Component />
          </div>
        ))}
      </div>
    </AppParticlesProvider>
  )
}
