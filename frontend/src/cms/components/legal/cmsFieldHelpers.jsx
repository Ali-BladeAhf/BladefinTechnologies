'use client'

export function Field({ label, children, full }) {
  const filled =
    children?.props?.value != null && String(children.props.value).length > 0

  return (
    <label
      className={`cms-home__field${full ? ' cms-home__field--full' : ''}${
        filled ? ' is-filled' : ''
      }`}
    >
      {children}
      <span className="cms-home__label">{label}</span>
    </label>
  )
}

export function TextInput({ value, onChange, ...rest }) {
  return (
    <input
      className="cms-home__input"
      value={value ?? ''}
      placeholder=" "
      onChange={(e) => onChange(e.target.value)}
      {...rest}
    />
  )
}

export function TextArea({ value, onChange, ...rest }) {
  return (
    <textarea
      className="cms-home__input cms-home__textarea"
      value={value ?? ''}
      placeholder=" "
      onChange={(e) => onChange(e.target.value)}
      {...rest}
    />
  )
}

export function slugifyId(text, fallbackPrefix = 'section') {
  const base = String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return base || `${fallbackPrefix}-${Date.now().toString(36)}`
}

export function uniqueSectionId(desired, sections, excludeIndex = -1) {
  const used = new Set(
    (sections || [])
      .map((s, i) => (i === excludeIndex ? null : s?.id))
      .filter(Boolean)
  )
  let id = desired || slugifyId('', 'section')
  if (!used.has(id)) return id
  let n = 2
  while (used.has(`${id}-${n}`)) n += 1
  return `${id}-${n}`
}
