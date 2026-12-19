'use client'

import ParticlesBackground, {
  AppParticlesProvider,
  preloaderParticleOptions,
} from './ParticlesBackground'

/**
 * Shared preloader markup used by the first-load overlay and page transitions.
 * Visual design stays in SitePreloader.css — do not restyle this separately.
 */
export default function SitePreloaderView({
  rootRef,
  exiting = false,
  statusText,
  logoSrc,
  brandName,
  particlesId = 'site-preloader-particles',
  className = '',
}) {
  return (
    <div
      ref={rootRef}
      className={`site-preloader${exiting ? ' is-exiting' : ''}${
        className ? ` ${className}` : ''
      }`}
      role="status"
      aria-live="polite"
      aria-busy={!exiting}
      aria-label="Loading Bladefin Technologies"
    >
      <AppParticlesProvider>
        <ParticlesBackground
          id={particlesId}
          className="site-preloader__particles"
          options={preloaderParticleOptions}
        />
      </AppParticlesProvider>

      <div className="site-preloader__glow" aria-hidden="true" />

      <div className="site-preloader__stage">
        <div className="site-preloader__brand" aria-hidden="true">
          <img
            className="site-preloader__logo"
            src={logoSrc}
            alt=""
            width={32}
            height={32}
            decoding="async"
          />
          <div className="site-preloader__brand-text">
            <p className="site-preloader__name">{brandName}</p>
            <p className="site-preloader__tag">Built to last, not just to ship</p>
          </div>
        </div>

        <div className="site-preloader__loader">
          <div className="site-preloader__wave" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
            <span />
          </div>
          <p className="site-preloader__status">{statusText}</p>
        </div>
      </div>
    </div>
  )
}
