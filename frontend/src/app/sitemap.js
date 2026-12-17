const SITE_URL = 'https://bladefintechnologies.com'

const STATIC_PATHS = [
  '/',
  '/about',
  '/industries',
  '/work',
  '/careers',
  '/contact',
  '/faq',
  '/privacy',
  '/terms',
  '/cookies',
]

const SERVICE_SLUGS = [
  'dynamics-365-erp',
  'dynamics-365-crm',
  'microsoft-power-platform',
  'salesforce',
  'cloud-microsoft-copilot',
  'ai-machine-learning',
]

export default function sitemap() {
  const lastModified = new Date()

  const staticEntries = STATIC_PATHS.map((path) => ({
    url: path === '/' ? SITE_URL : `${SITE_URL}${path}`,
    lastModified,
    changeFrequency: path === '/' ? 'weekly' : 'monthly',
    priority: path === '/' ? 1 : 0.7,
  }))

  const serviceEntries = SERVICE_SLUGS.map((slug) => ({
    url: `${SITE_URL}/services/${slug}`,
    lastModified,
    changeFrequency: 'monthly',
    priority: 0.8,
  }))

  return [...staticEntries, ...serviceEntries]
}
