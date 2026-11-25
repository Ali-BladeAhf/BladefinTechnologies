'use client'

import { useEffect, useRef } from 'react'
import powerPlatformLogo from '../assets/logos/power-apps.svg'
import { assetSrc } from '../lib/asset'
import { useAppSelector } from '../store/hooks'
import { selectPlatformsSection } from '../store/slices/home/platformsSlice'
import '../styles/PlatformsWeDeliver.css'

const MARQUEE_PX_PER_SEC = 42

const platformRows = [
  [
    { name: 'Dynamics 365', icon: 'simple-icons/dynamics365', color: '#002050' },
    { name: 'Power Platform', src: assetSrc(powerPlatformLogo) },
    { name: 'Power BI', icon: 'logos/microsoft-power-bi' },
    { name: 'Azure', icon: 'logos/microsoft-azure' },
    { name: 'Azure DevOps', icon: 'simple-icons/azuredevops', color: '#0078D7' },
    { name: 'Microsoft Copilot', icon: 'thesvg-color/microsoft-copilot' },
  ],
  [
    { name: '.NET', icon: 'logos/dotnet' },
    { name: 'Salesforce', icon: 'logos/salesforce' },
    { name: 'Python', icon: 'logos/python' },
    { name: 'TensorFlow', icon: 'logos/tensorflow' },
    { name: 'PyTorch', icon: 'logos/pytorch-icon' },
    { name: 'scikit-learn', icon: 'simple-icons/scikitlearn', color: '#F7931E' },
    { name: 'NumPy', icon: 'logos/numpy' },
    { name: 'Pandas', icon: 'logos/pandas' },
    { name: 'Jupyter', icon: 'logos/jupyter' },
    { name: 'FastAPI', icon: 'simple-icons/fastapi', color: '#009688' },
  ],
  [
    { name: 'AWS', icon: 'logos/aws' },
    { name: 'Google Cloud', icon: 'logos/google-cloud' },
    { name: 'React', icon: 'logos/react' },
    { name: 'Node.js', icon: 'logos/nodejs-icon' },
    { name: 'PostgreSQL', icon: 'logos/postgresql' },
    { name: 'MySQL', icon: 'logos/mysql-icon' },
    { name: 'MongoDB', icon: 'logos/mongodb-icon' },
    { name: 'Redis', icon: 'logos/redis' },
    { name: 'Snowflake', icon: 'logos/snowflake-icon' },
    { name: 'Databricks', icon: 'logos/databricks-icon' },
    { name: 'GraphQL', icon: 'logos/graphql' },
    { name: 'Elastic', icon: 'logos/elasticsearch' },
    { name: 'Docker', icon: 'logos/docker-icon' },
    { name: 'Kubernetes', icon: 'logos/kubernetes' },
    { name: 'Terraform', icon: 'logos/terraform-icon' },
    { name: 'Grafana', icon: 'logos/grafana' },
  ],
]

const LOOP_COPIES = 3

function logoUrl(platform) {
  if (platform.src) return platform.src
  const base = `https://api.iconify.design/${platform.icon}.svg`
  return platform.color
    ? `${base}?color=${encodeURIComponent(platform.color)}`
    : base
}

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
              <img
                className="platforms__logo"
                src={logoUrl(platform)}
                alt=""
                loading="lazy"
                width={40}
                height={40}
              />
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
        {platformRows.map((row, index) => (
          <PlatformRow
            key={row[0].name}
            platforms={row}
            direction={index % 2 === 0 ? 'left' : 'right'}
          />
        ))}
      </div>
    </section>
  )
}
