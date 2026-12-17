'use client'

import { useEffect, useState } from 'react'
import Particles, { ParticlesProvider } from '@tsparticles/react'
import { loadSlim } from '@tsparticles/slim'

/**
 * Constellation network (particles.js-style) tuned to brand colours.
 */
export const heroParticleOptions = {
  fullScreen: { enable: false },
  background: { color: { value: 'transparent' } },
  fpsLimit: 60,
  detectRetina: true,
  particles: {
    number: {
      value: 90,
      density: { enable: true, width: 1000, height: 800 },
    },
    color: { value: '#0a8a8f' },
    links: {
      enable: true,
      color: '#1a6b70',
      distance: 130,
      opacity: 0.35,
      width: 0.8,
    },
    move: {
      enable: true,
      speed: 1.1,
      direction: 'none',
      random: true,
      straight: false,
      outModes: { default: 'bounce' },
    },
    opacity: { value: { min: 0.35, max: 0.7 } },
    size: { value: { min: 1, max: 2.5 } },
  },
  interactivity: {
    detectsOn: 'window',
    events: {
      onHover: {
        enable: true,
        mode: ['grab', 'attract'],
      },
      onClick: { enable: false },
    },
    modes: {
      grab: {
        distance: 180,
        links: {
          opacity: 0.75,
          color: '#0a8a8f',
        },
      },
      attract: {
        distance: 220,
        duration: 0.4,
        speed: 1.2,
        factor: 2,
        maxSpeed: 10,
        easing: 'ease-out-quad',
      },
    },
  },
}

/** Light full-viewport constellation for the first-load site preloader. */
export const preloaderParticleOptions = {
  fullScreen: { enable: false },
  background: { color: { value: 'transparent' } },
  fpsLimit: 60,
  detectRetina: true,
  particles: {
    number: {
      value: 68,
      density: { enable: true, width: 1100, height: 900 },
    },
    color: { value: ['#0a8a8f', '#1a6b70', '#04565a'] },
    links: {
      enable: true,
      color: '#1a6b70',
      distance: 135,
      opacity: 0.28,
      width: 0.75,
    },
    move: {
      enable: true,
      speed: 0.8,
      direction: 'none',
      random: true,
      straight: false,
      outModes: { default: 'out' },
    },
    opacity: { value: { min: 0.28, max: 0.62 } },
    size: { value: { min: 1, max: 2.3 } },
  },
  interactivity: {
    detectsOn: 'window',
    events: {
      onHover: {
        enable: true,
        mode: 'grab',
      },
      onClick: { enable: false },
    },
    modes: {
      grab: {
        distance: 160,
        links: {
          opacity: 0.55,
          color: '#0a8a8f',
        },
      },
    },
  },
}

export async function initParticlesEngine(engine) {
  await loadSlim(engine)
}

export function AppParticlesProvider({ children }) {
  return <ParticlesProvider init={initParticlesEngine}>{children}</ParticlesProvider>
}

/**
 * Absolute-fill particle canvas for a relative section background.
 * Must render under AppParticlesProvider.
 */
export default function ParticlesBackground({
  id = 'section-particles',
  className = '',
  options = heroParticleOptions,
}) {
  // Mount only after client hydration — tsparticles mutates the DOM and can
  // throw insertBefore NotFoundError if it runs during SSR/hydration races.
  const [mounted, setMounted] = useState(false)
  const [allowMotion, setAllowMotion] = useState(true)

  useEffect(() => {
    setMounted(true)
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setAllowMotion(!media.matches)
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])

  if (!mounted || !allowMotion) return null

  return (
    <Particles
      id={id}
      className={className || 'home-hero__particles'}
      style={{ width: '100%', height: '100%' }}
      options={options}
    />
  )
}
