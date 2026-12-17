import { SITE_URL } from '../lib/siteSeo'

const STATIC_PATHS = [
  { path: '/', priority: 1, changeFrequency: 'weekly' },
  { path: '/about', priority: 0.9, changeFrequency: 'monthly' },
  { path: '/contact', priority: 0.9, changeFrequency: 'monthly' },
  { path: '/careers', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/services/dynamics-365-erp', priority: 0.85, changeFrequency: 'monthly' },
  { path: '/industries', priority: 0.85, changeFrequency: 'monthly' },
  { path: '/work', priority: 0.85, changeFrequency: 'monthly' },
  { path: '/faq', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/privacy', priority: 0.3, changeFrequency: 'yearly' },
  { path: '/terms', priority: 0.3, changeFrequency: 'yearly' },
  { path: '/cookies', priority: 0.3, changeFrequency: 'yearly' },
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

  const staticEntries = STATIC_PATHS.map(({ path, priority, changeFrequency }) => ({
    url: path === '/' ? SITE_URL : `${SITE_URL}${path}`,
    lastModified,
    changeFrequency,
    priority,
  }))

  const serviceEntries = SERVICE_SLUGS.filter(
    (slug) => slug !== 'dynamics-365-erp',
  ).map((slug) => ({
    url: `${SITE_URL}/services/${slug}`,
    lastModified,
    changeFrequency: 'monthly',
    priority: 0.8,
  }))

  return [...staticEntries, ...serviceEntries]
}
