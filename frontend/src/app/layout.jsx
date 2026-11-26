import './globals.css'

export const metadata = {
  title: {
    default: 'Bladefin Technologies',
    template: '%s | Bladefin Technologies',
  },
  description:
    'Consulting and implementation partner for Microsoft Dynamics 365, Salesforce, Cloud, Copilot, and AI.',
  icons: {
    icon: '/favicon.svg',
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
