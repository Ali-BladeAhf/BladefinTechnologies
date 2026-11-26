import './globals.css'

export const metadata = {
  title: {
    default: 'Bladefin Technologies',
    template: '%s | Bladefin Technologies',
  },
  description:
    'Consulting and implementation partner for Microsoft Dynamics 365, Salesforce, Cloud, Copilot, and AI.',
  icons: {
    icon: [
      { url: '/images/logos/favicon.svg', type: 'image/svg+xml' },
      { url: '/images/logos/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/images/logos/favicon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/favicon.ico', sizes: 'any' },
    ],
    shortcut: '/favicon.ico',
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
