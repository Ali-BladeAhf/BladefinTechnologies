import { Suspense } from 'react'
import StoreProvider from '../../store/StoreProvider'
import CmsShell from '../../cms/components/CmsShell'
import CmsAuthGate from '../../cms/components/CmsAuthGate'
import SiteFavicon from '../../components/SiteFavicon'
import { ToastProvider } from '../../components/toast/ToastProvider'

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
      <ToastProvider>
        <SiteFavicon />
        <Suspense fallback={null}>
          <CmsAuthGate>
            <CmsShell>{children}</CmsShell>
          </CmsAuthGate>
        </Suspense>
      </ToastProvider>
    </StoreProvider>
  )
}
