import { Suspense } from 'react'
import StoreProvider from '../../store/StoreProvider'
import CmsShell from '../../cms/components/CmsShell'
import CmsAuthGate from '../../cms/components/CmsAuthGate'
import SiteFavicon from '../../components/SiteFavicon'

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
      <SiteFavicon />
      <Suspense
        fallback={
          <div className="cms-auth">
            <p className="cms-home__status">Loading CMS…</p>
          </div>
        }
      >
        <CmsAuthGate>
          <CmsShell>{children}</CmsShell>
        </CmsAuthGate>
      </Suspense>
    </StoreProvider>
  )
}
