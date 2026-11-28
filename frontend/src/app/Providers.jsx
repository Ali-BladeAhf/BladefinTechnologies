'use client'

import StoreProvider from '../store/StoreProvider'
import SmoothScroll from '../components/SmoothScroll'
import ScrollToTop from '../components/ScrollToTop'
import SiteFavicon from '../components/SiteFavicon'
import SiteFooter from '../components/SiteFooter'
import ContentGate from '../components/ContentGate'
import { ConsentProvider } from '../consent/ConsentProvider'
import { CookieBanner } from '../consent/CookieBanner'
import { PreferencesDialog } from '../consent/PreferencesDialog'
import { ToastProvider } from '../components/toast/ToastProvider'

export default function Providers({ children }) {
  return (
    <StoreProvider>
      <ToastProvider>
        <SiteFavicon />
        <ConsentProvider>
          <SmoothScroll>
            <ContentGate requireServices>
              {children}
              <SiteFooter />
            </ContentGate>
            <ScrollToTop />
          </SmoothScroll>
          <CookieBanner />
          <PreferencesDialog />
        </ConsentProvider>
      </ToastProvider>
    </StoreProvider>
  )
}
