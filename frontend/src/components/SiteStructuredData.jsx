import { buildHomeJsonLdGraph } from '../lib/siteSeo'

/**
 * Homepage JSON-LD for Google site name, organization logo, and navigation.
 * Sitelinks remain algorithmic; this markup helps Google understand the brand.
 */
export default function SiteStructuredData() {
  const jsonLd = buildHomeJsonLdGraph()
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  )
}
