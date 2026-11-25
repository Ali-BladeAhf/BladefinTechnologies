'use client'

import {
  resolveJobClipStyle,
  clipPathForIndex as clipPathForListIndex,
} from '../content/clipPaths'
import JobLogoMark from './JobLogoMark'
import '../styles/CareersOpenRoles.css'

/** Overlay inset variant for BL/BR chamfer clip styles (2, 5 → high). */
export const CAREERS_CARD_OVERLAY_CLASS = [
  'careers-roles__card-overlay--low',
  'careers-roles__card-overlay--high',
  'careers-roles__card-overlay--low',
]

export function clipPathForIndex(index) {
  return clipPathForListIndex(index)
}

/**
 * Public Careers card chrome — same clip-path / meta / overlay as the site.
 * Uses job.clipStyle (1–6) when set; otherwise rotates by list index.
 * `action` replaces the Apply CTA (e.g. CMS actions live outside the card).
 */
export default function CareersRoleCard({
  track,
  index = 0,
  action = null,
  className = '',
}) {
  const { clipPath, styleIndex } = resolveJobClipStyle(track, index)

  return (
    <li
      className={`careers-roles__card${className ? ` ${className}` : ''}`}
      style={{ clipPath }}
    >
      <div className="careers-roles__card-shell" style={{ clipPath }}>
        <div className="careers-roles__card-logo-wrap" aria-hidden="true">
          {track.logo ? (
            <JobLogoMark
              src={track.logo}
              size={40}
              className="careers-roles__card-logo"
              imgClassName="careers-roles__card-logo"
            />
          ) : null}
        </div>

        <dl className="careers-roles__meta">
          <div className="careers-roles__meta-item">
            <dt>Experience</dt>
            <dd>{track.experience || '—'}</dd>
          </div>
          <div className="careers-roles__meta-item">
            <dt>Vacancies</dt>
            <dd>{track.vacancies || '—'}</dd>
          </div>
          <div className="careers-roles__meta-item">
            <dt>Gender</dt>
            <dd>{track.gender || '—'}</dd>
          </div>
          <div className="careers-roles__meta-item">
            <dt>Location</dt>
            <dd>{track.location || '—'}</dd>
          </div>
        </dl>

        <div
          className={`careers-roles__card-overlay ${CAREERS_CARD_OVERLAY_CLASS[styleIndex]}`}
        >
          <p className="careers-roles__card-title">
            <span className="careers-roles__card-title-back" aria-hidden="true">
              {track.title}
            </span>
            <span className="careers-roles__card-title-front">{track.title}</span>
          </p>
          <p className="careers-roles__card-text">
            {track.text || track.description}
          </p>
        </div>

        {action ? (
          <div
            className={`careers-roles__card-footer ${CAREERS_CARD_OVERLAY_CLASS[styleIndex]}`}
          >
            {action}
          </div>
        ) : null}
      </div>
    </li>
  )
}
