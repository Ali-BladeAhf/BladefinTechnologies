'use client'

import { useEffect, useRef } from 'react'
import AppIcon from './AppIcon'
import { EXPERTISE_PLATFORM_ROWS } from '../lib/expertisePlatforms'
import { useAppSelector } from '../store/hooks'
import { selectPlatformsSection } from '../store/slices/home/platformsSlice'
import '../styles/PlatformsWeDeliver.css'

function PlatformLogo({ platform }) {
  if (platform.src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        className="platforms__logo"
        src={platform.src}
        alt=""
        loading="lazy"
        width={40}
        height={40}
      />
    )
  }

  return (
    <AppIcon
      icon={platform.icon.replace('/', ':')}
      size={40}
      className="platforms__logo"
      style={platform.color ? { color: platform.color } : undefined}
    />
  )
}

const MARQUEE_PX_PER_SEC = 42
const LOOP_COPIES = 3

function buildSeamlessLoop(platforms) {
  const sequence = Array.from({ length: LOOP_COPIES }, () => platforms).flat()
  return [...sequence, ...sequence]
}

function PlatformRow({ platforms, direction }) {
  const trackRef = useRef(null)
  const loop = buildSeamlessLoop(platforms)

  useEffect(() => {
    const track = trackRef.current
    if (!track) return undefined

    const syncSpeed = () => {
      const distance = track.scrollWidth / 2
      const duration = Math.max(18, distance / MARQUEE_PX_PER_SEC)
      track.style.animationDuration = `${duration}s`
    }

    syncSpeed()

    const resizeObserver = new ResizeObserver(syncSpeed)
    resizeObserver.observe(track)
    window.addEventListener('resize', syncSpeed)

    return () => {
      resizeObserver.disconnect()
      window.removeEventListener('resize', syncSpeed)
    }
  }, [platforms])

  return (
    <div className={`platforms__row platforms__row--${direction}`}>
      <ul ref={trackRef} className="platforms__track">
        {loop.map((platform, index) => (
          <li key={`${platform.name}-${index}`} className="platforms__item">
            <span className="platforms__tile">
              <PlatformLogo platform={platform} />
            </span>
            <span className="platforms__name">{platform.name}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function PlatformsWeDeliver() {
  const cmsSection = useAppSelector(selectPlatformsSection)
  if (!cmsSection) return null

  return (
    <section
      className="platforms"
      id="platforms"
      aria-labelledby="platforms-heading"
    >
      <div className="platforms__header">
        <h2 id="platforms-heading" className="platforms__watermark">
          {cmsSection.watermark}
        </h2>
        <p className="platforms__lead">{cmsSection.lead}</p>
      </div>

      <div className="platforms__marquee" aria-hidden="true">
        {EXPERTISE_PLATFORM_ROWS.map((row, index) => (
          <PlatformRow
            key={`platforms-row-${index}`}
            platforms={row}
            direction={index % 2 === 0 ? 'left' : 'right'}
          />
        ))}
      </div>
    </section>
  )
}
