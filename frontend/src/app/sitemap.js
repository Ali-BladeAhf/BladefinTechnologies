import {
  SERVICE_SLUGS,
  SITE_URL,
  SITEMAP_PATHS,
} from '../lib/siteSeo'

export default function sitemap() {
  const lastModified = new Date()

  const staticEntries = SITEMAP_PATHS.map(({ path, priority, changeFrequency }) => ({
    url: path === '/' ? `${SITE_URL}/` : `${SITE_URL}${path}`,
    lastModified,
    changeFrequency,
    priority,
  }))

  const serviceEntries = SERVICE_SLUGS.map((slug) => ({
    url: `${SITE_URL}/services/${slug}`,
    lastModified,
    changeFrequency: 'monthly',
    priority: slug === 'dynamics-365-erp' ? 0.85 : 0.8,
  }))

  return [...staticEntries, ...serviceEntries]
}
