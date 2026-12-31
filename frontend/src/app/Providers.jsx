'use client'

import StoreProvider from '../store/StoreProvider'
import SmoothScroll from '../components/SmoothScroll'
import ScrollToTop from '../components/ScrollToTop'
import SiteFooter from '../components/SiteFooter'
import ContentGate from '../components/ContentGate'
import PageTransition from '../components/PageTransition'
import PublicRouteLoader from '../components/PublicRouteLoader'
import { ConsentProvider } from '../consent/ConsentProvider'
import { CookieBanner } from '../consent/CookieBanner'
import { PreferencesDialog } from '../consent/PreferencesDialog'
import { ToastProvider } from '../components/toast/ToastProvider'

export default function Providers({ children }) {
  return (
    <StoreProvider>
      <PublicRouteLoader />
      <ToastProvider>
        <ConsentProvider>
          <SmoothScroll>
            <ContentGate>
              <PageTransition>
                {children}
                <SiteFooter />
              </PageTransition>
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
