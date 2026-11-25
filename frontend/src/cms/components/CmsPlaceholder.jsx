'use client'

export default function CmsPlaceholder({
  title,
  description = 'CRUD for this section will be connected to the CMS API in the next phase.',
}) {
  return (
    <section className="cms-panel" aria-labelledby="cms-placeholder-heading">
      <h2 id="cms-placeholder-heading" className="cms-panel__title">
        {title}
      </h2>
      <p className="cms-panel__text">{description}</p>
    </section>
  )
}
