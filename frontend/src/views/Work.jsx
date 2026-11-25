'use client'

import { useEffect } from 'react'
import Navbar from '../components/Navbar'
import WorkHero from '../components/WorkHero'
import WorkIntro from '../components/WorkIntro'
import WorkEngagements from '../components/WorkEngagements'
import WorkTestimonials from '../components/WorkTestimonials'
import WorkCTA from '../components/WorkCTA'
import { AppParticlesProvider } from '../components/ParticlesBackground'
import { useAppSelector } from '../store/hooks'
import { selectContentData } from '../store/slices/contentSlice'

export default function Work() {
  const work = useAppSelector(selectContentData('work')) || {}
  const workSeo = work.seo || {}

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
      <div className="home-page work-page">
        <Navbar />
        <WorkHero />
        <WorkIntro />
        <WorkEngagements />
        <WorkTestimonials />
        <WorkCTA />
      </div>
    </AppParticlesProvider>
  )
}
