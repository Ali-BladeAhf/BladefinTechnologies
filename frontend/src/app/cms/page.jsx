import Link from 'next/link'

export const metadata = {
  title: 'Dashboard',
}

const quickLinks = [
  { href: '/cms/services', label: 'Manage services' },
  { href: '/cms/content/work', label: 'Edit work page' },
  { href: '/cms/content/careers', label: 'Edit careers' },
  { href: '/cms/leads', label: 'View leads' },
  { href: '/cms/media', label: 'Media library' },
  { href: '/cms/legal/faq', label: 'Edit FAQ' },
]

export default function CmsDashboardPage() {
  return (
    <div>
      <section className="cms-panel" aria-labelledby="cms-dash-heading">
        <h2 id="cms-dash-heading" className="cms-panel__title">
          Welcome to Bladefin CMS
        </h2>
        <p className="cms-panel__text">
          Use the sidebar to manage website content. Editors will add, update, and
          remove page copy, services, careers, legal docs, leads, and media from
          here — backed by the Express + MongoDB API.
        </p>

        <div className="cms-stat-grid" aria-label="Coming soon stats">
          <div className="cms-stat">
            <p className="cms-stat__label">Services</p>
            <p className="cms-stat__value">—</p>
          </div>
          <div className="cms-stat">
            <p className="cms-stat__label">Content blocks</p>
            <p className="cms-stat__value">—</p>
          </div>
          <div className="cms-stat">
            <p className="cms-stat__label">Leads</p>
            <p className="cms-stat__value">—</p>
          </div>
          <div className="cms-stat">
            <p className="cms-stat__label">Media</p>
            <p className="cms-stat__value">—</p>
          </div>
        </div>
      </section>

      <section
        className="cms-panel"
        style={{ marginTop: '1rem' }}
        aria-labelledby="cms-quick-heading"
      >
        <h2 id="cms-quick-heading" className="cms-panel__title">
          Quick links
        </h2>
        <p className="cms-panel__text" style={{ marginBottom: '0.85rem' }}>
          Shell navigation is live. CRUD screens arrive in the next phases.
        </p>
        <ul
          style={{
            margin: 0,
            padding: 0,
            listStyle: 'none',
            display: 'grid',
            gap: '0.45rem',
            gridTemplateColumns: 'repeat(auto-fit, minmax(12rem, 1fr))',
          }}
        >
          {quickLinks.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                style={{
                  display: 'block',
                  padding: '0.65rem 0.8rem',
                  borderRadius: '0.55rem',
                  background: 'var(--color-accent-soft)',
                  border: '1px solid rgba(10, 138, 143, 0.14)',
                  color: 'var(--color-brand)',
                  fontWeight: 700,
                  fontSize: '0.88rem',
                }}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
