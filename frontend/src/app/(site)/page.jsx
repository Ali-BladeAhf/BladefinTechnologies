import Home from '../../views/Home'
import SiteStructuredData from '../../components/SiteStructuredData'
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '../../lib/siteSeo'

export const metadata = {
  title: {
    absolute: SITE_NAME,
  },
  description: SITE_DESCRIPTION,
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    siteName: SITE_NAME,
    type: 'website',
  },
}

export default function HomePage() {
  return (
    <>
      <SiteStructuredData />
      <Home />
    </>
  )
}
