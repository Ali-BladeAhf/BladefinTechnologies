'use client'

import { JOB_ICON_GROUPS, findJobIconBySrc } from '../../config/jobIcons'

/**
 * Render icons the same way as public Home Platforms / Our Expertise:
 * <img src="https://api.iconify.design/..."> or local SVG path.
 */
function IconPreview({ option }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="cms-job-logo-picker__img"
      src={option.src}
      alt=""
      width={28}
      height={28}
      loading="lazy"
    />
  )
}

export default function JobLogoPicker({ value, onChange }) {
  const selected = findJobIconBySrc(value)

  return (
    <div className="cms-job-logo-picker">
      <div className="cms-job-logo-picker__head">
        <h4 className="cms-home__tabpanel-title">Card icon</h4>
        <p className="cms-home__section-meta">
          Same logos as Home → Our Expertise, plus related job-stack icons
        </p>
      </div>

      {JOB_ICON_GROUPS.map((group) => (
        <div key={group.id} className="cms-job-logo-picker__group">
          <p className="cms-job-logo-picker__group-label">{group.label}</p>
          <div
            className="cms-job-logo-picker__grid"
            role="listbox"
            aria-label={group.label}
          >
            {group.icons.map((option) => {
              const isSelected =
                value === option.src || selected?.id === option.id
              return (
                <button
                  key={option.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  title={option.label}
                  className={`cms-job-logo-picker__item${
                    isSelected ? ' is-selected' : ''
                  }`}
                  onClick={() => onChange(option.src)}
                >
                  <span className="cms-job-logo-picker__icon" aria-hidden="true">
                    <IconPreview option={option} />
                  </span>
                  <span className="cms-job-logo-picker__label">{option.label}</span>
                </button>
              )
            })}
          </div>
        </div>
      ))}

      {selected ? (
        <p className="cms-home__status">
          Selected: <strong>{selected.label}</strong>
        </p>
      ) : value ? (
        <p className="cms-home__status">
          Custom logo URL is set. Pick an icon above to replace it.
        </p>
      ) : (
        <p className="cms-home__status">No icon selected yet.</p>
      )}
    </div>
  )
}
