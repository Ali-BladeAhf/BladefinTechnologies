'use client'

import Navbar from '../components/Navbar'
import ContactHero from '../components/ContactHero'
import ContactOffices from '../components/ContactOffices'
import { AppParticlesProvider } from '../components/ParticlesBackground'

export default function Contact() {
  return (
    <AppParticlesProvider>
      <div className="home-page contact-page">
        <Navbar />
        <ContactHero />
        <ContactOffices />
      </div>
    </AppParticlesProvider>
  )
}
