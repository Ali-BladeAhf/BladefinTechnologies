import './globals.css'
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
} from '../lib/siteSeo'

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    'Bladefin Technologies',
    'Microsoft Dynamics 365',
    'Salesforce',
    'Power Platform',
    'Cloud',
    'Copilot',
    'AI',
    'IT consulting',
  ],
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: SITE_URL,
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: '/images/logos/bladefin-mark.png',
        width: 512,
        height: 512,
        alt: SITE_NAME,
      },
    ],
  },
  twitter: {
    card: 'summary',
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    images: ['/images/logos/bladefin-mark.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  icons: {
    // Google prefers a stable square PNG larger than 48×48 for search favicons.
    icon: [
      { url: '/images/logos/favicon-48.png', sizes: '48x48', type: 'image/png' },
      { url: '/images/logos/favicon-32.png', sizes: '32x32', type: 'image/png' },
      {
        url: '/images/logos/favicon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      { url: '/images/logos/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico', sizes: 'any' },
    ],
    shortcut: '/images/logos/favicon-48.png',
    apple: [{ url: '/images/logos/apple-touch-icon.png', sizes: '180x180' }],
  },
}

export default function RootLayout({ children }) {
  return (
    // suppressHydrationWarning: browser extensions (e.g. ColorZilla's
    // cz-shortcut-listen) and Lenis may mutate <html>/<body> before hydrate.
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  )
}
