export const SITE_URL = 'https://bladefintechnologies.com'
export const SITE_NAME = 'Bladefin Technologies'
export const SITE_LEGAL_NAME = 'Bladefin Technologies INC'
export const SITE_DESCRIPTION =
  'Consulting and implementation partner for Microsoft Dynamics 365, Salesforce, Cloud, Copilot, and AI.'
export const SITE_LOGO = `${SITE_URL}/images/logos/bladefin-mark.png`
/** Stable favicon URL Google Search prefers (≥48×48 PNG). */
export const SITE_FAVICON = `${SITE_URL}/images/logos/favicon-48.png`

/** Public service page slugs included in the sitemap. */
export const SERVICE_SLUGS = [
  'dynamics-365-erp',
  'dynamics-365-crm',
  'microsoft-power-platform',
  'salesforce',
  'cloud-microsoft-copilot',
  'ai-machine-learning',
]

/** Indexable marketing / legal paths for sitemap.xml. */
export const SITEMAP_PATHS = [
  { path: '/', priority: 1, changeFrequency: 'weekly' },
  { path: '/about', priority: 0.9, changeFrequency: 'monthly' },
  { path: '/contact', priority: 0.9, changeFrequency: 'monthly' },
  { path: '/careers', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/industries', priority: 0.85, changeFrequency: 'monthly' },
  { path: '/work', priority: 0.85, changeFrequency: 'monthly' },
  { path: '/faq', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/privacy', priority: 0.3, changeFrequency: 'yearly' },
  { path: '/terms', priority: 0.3, changeFrequency: 'yearly' },
  { path: '/cookies', priority: 0.3, changeFrequency: 'yearly' },
]

/** Primary pages Google commonly promotes as sitelinks. */
export const SITE_NAV = [
  { name: 'About Us', path: '/about' },
  { name: 'Services', path: '/services/dynamics-365-erp' },
  { name: 'Industries', path: '/industries' },
  { name: 'Our Work', path: '/work' },
  { name: 'Careers', path: '/careers' },
  { name: 'Contact Us', path: '/contact' },
]

export function buildWebsiteJsonLd() {
  return {
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: SITE_NAME,
    alternateName: ['Bladefin', SITE_LEGAL_NAME],
    url: `${SITE_URL}/`,
    description: SITE_DESCRIPTION,
    publisher: { '@id': `${SITE_URL}/#organization` },
    inLanguage: 'en-US',
  }
}

export function buildOrganizationJsonLd() {
  return {
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: SITE_NAME,
    legalName: SITE_LEGAL_NAME,
    url: `${SITE_URL}/`,
    logo: {
      '@type': 'ImageObject',
      url: SITE_LOGO,
      width: 512,
      height: 512,
    },
    image: SITE_LOGO,
    description: SITE_DESCRIPTION,
    email: 'hr@bladefintechnologies.com',
    telephone: '+1-206-590-9006',
    sameAs: ['https://www.linkedin.com/company/bladefintechnologies'],
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'customer service',
        email: 'hr@bladefintechnologies.com',
        telephone: '+1-206-590-9006',
        availableLanguage: ['English'],
      },
    ],
  }
}

export function buildSiteNavigationJsonLd() {
  return {
    '@type': 'ItemList',
    '@id': `${SITE_URL}/#sitenavigation`,
    name: `${SITE_NAME} primary navigation`,
    itemListElement: SITE_NAV.map((item, index) => ({
      '@type': 'SiteNavigationElement',
      position: index + 1,
      name: item.name,
      url: `${SITE_URL}${item.path}`,
    })),
  }
}

export function buildHomeJsonLdGraph() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationJsonLd(),
      buildWebsiteJsonLd(),
      buildSiteNavigationJsonLd(),
    ],
  }
}
