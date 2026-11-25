'use client'

import AppIcon from './AppIcon'
import {
  WORLD_HEIGHT,
  WORLD_WIDTH,
  projectToWorld,
} from '../data/worldMap'
import worldMapImage from '../assets/images/world-map.png'
import { assetSrc } from '../lib/asset'

function placeLocation(location) {
  const { x, y } = projectToWorld(location.lat, location.lon)
  const left = (x / WORLD_WIDTH) * 100
  const top = (y / WORLD_HEIGHT) * 100
  const align = left < 26 ? 'start' : left > 74 ? 'end' : 'center'
  return { ...location, x, y, left, top, align }
}

export default function ContactDotMap({ locations, activeId, onSelect }) {
  const placed = locations.map(placeLocation)

  let arcPath = null
  if (placed.length >= 2) {
    const [from, to] = placed
    const midX = (from.x + to.x) / 2
    const lift = Math.max(70, Math.abs(to.x - from.x) * 0.32)
    const midY = Math.min(from.y, to.y) - lift
    arcPath = `M${from.x} ${from.y} Q${midX} ${midY} ${to.x} ${to.y}`
  }

  return (
    <div className="contact-dot-map">
      <div
        className="contact-dot-map__stage"
        style={{ aspectRatio: `${WORLD_WIDTH} / ${WORLD_HEIGHT}` }}
      >
        <div
          className="contact-dot-map__land"
          style={{ WebkitMaskImage: `url(${assetSrc(worldMapImage)})`, maskImage: `url(${assetSrc(worldMapImage)})` }}
          aria-hidden="true"
        />

        <svg
          className="contact-dot-map__svg"
          viewBox={`0 0 ${WORLD_WIDTH} ${WORLD_HEIGHT}`}
          aria-hidden="true"
          focusable="false"
        >
          {arcPath ? <path className="contact-dot-map__arc" d={arcPath} /> : null}
        </svg>

        {placed.map((location) => {
          const isActive = location.id === activeId
          return (
            <div
              key={location.id}
              className={`contact-dot-map__spot${isActive ? ' is-active' : ''}`}
              data-align={location.align}
              style={{ left: `${location.left}%`, top: `${location.top}%` }}
            >
              <button
                type="button"
                className="contact-dot-map__pin"
                aria-pressed={isActive}
                aria-label={`${location.title}, ${location.region}`}
                onClick={() => onSelect(isActive ? null : location.id)}
              >
                <span className="contact-dot-map__ring" aria-hidden="true" />
                <span className="contact-dot-map__halo" aria-hidden="true" />
                <span className="contact-dot-map__core" aria-hidden="true" />
                <span className="contact-dot-map__tip" aria-hidden="true">
                  {location.title}
                </span>
              </button>

              {isActive ? (
                <div className="contact-dot-map__card" role="group" aria-label={location.title}>
                  <p className="contact-dot-map__card-region">{location.region}</p>
                  <p className="contact-dot-map__card-title">{location.title}</p>
                  <p className="contact-dot-map__card-detail">{location.detail}</p>
                  <a
                    className="contact-dot-map__card-link"
                    href={location.mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <span>Open in Maps</span>
                    <AppIcon icon="lucide:external-link" size={11} strokeWidth={2.2} />
                  </a>
                </div>
              ) : null}
            </div>
          )
        })}
      </div>
    </div>
  )
}
