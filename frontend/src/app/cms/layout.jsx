import StoreProvider from '../../store/StoreProvider'
import CmsShell from '../../cms/components/CmsShell'

export const metadata = {
  title: {
    default: 'CMS',
    template: '%s | Bladefin CMS',
  },
  robots: {
    index: false,
    follow: false,
  },
}

export default function CmsLayout({ children }) {
  return (
    <StoreProvider>
      <CmsShell>{children}</CmsShell>
    </StoreProvider>
  )
}
