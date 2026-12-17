'use client'

import Link from 'next/link'
import AppIcon from './AppIcon'
import logoFallback from '../assets/bladefin-logo.png'
import { assetSrc } from '../lib/asset'
import { resolveMediaUrl } from '../lib/mediaUrl'
import { useAppSelector } from '../store/hooks'
import { selectContentData } from '../store/slices/contentSlice'
import {
  phoneToTel,
  selectSiteEmails,
  selectSiteLogo,
  selectSiteName,
  selectSitePhones,
  selectSiteSocialLinks,
} from '../store/slices/siteSettingsSlice'
import { useConsent } from '../consent/useConsent'
import '../styles/SiteFooter.css'

const quickLinks = [
  { label: 'Home', to: '/' },
  { label: 'About Us', to: '/about' },
  { label: 'Industries', to: '/industries' },
  { label: 'Our Work', to: '/work' },
  { label: 'Careers', to: '/careers' },
  { label: 'Contact Us', to: '/contact' },
  { label: 'FAQ', to: '/faq' },
]

/** Legal page links — rendered in the footer bottom bar. */
const legalLinks = [
  { label: 'Privacy Policy', to: '/privacy' },
  { label: 'Terms of Use', to: '/terms' },
  { label: 'Cookie Notice', to: '/cookies' },
]

function FooterNavLink({ link }) {
  const content = (
    <>
      <span className="site-footer__dot" aria-hidden="true" />
      <span className="site-footer__link-label">{link.label}</span>
    </>
  )

  if (link.to.includes('#')) {
    return (
      <a className="site-footer__link" href={link.to}>
        {content}
      </a>
    )
  }

  return (
    <Link className="site-footer__link" href={link.to}>
      {content}
    </Link>
  )
}

function SocialLink({ item, compact = false }) {
  return (
    <a
      className={`site-footer__linkedin${compact ? ' site-footer__linkedin--icon' : ''}`}
      href={item.url}
      target="_blank"
      rel="noreferrer"
      aria-label={`Follow on ${item.label}`}
    >
      {!compact ? (
        <span className="site-footer__linkedin-text">
          Follow on {item.label}
        </span>
      ) : null}
      <span className="site-footer__linkedin-icon" aria-hidden="true">
        <span className="site-footer__linkedin-glyph site-footer__linkedin-glyph--default">
          <AppIcon icon={item.icon} size={12} />
        </span>
        <span className="site-footer__linkedin-glyph site-footer__linkedin-glyph--hover">
          <AppIcon icon={item.hoverIcon || item.icon} size={16} />
        </span>
      </span>
    </a>
  )
}

export default function SiteFooter() {
  const { openPreferences } = useConsent()
  const location = useAppSelector(selectContentData('location')) || {}
  const siteName = useAppSelector(selectSiteName)
  const siteLogo = useAppSelector(selectSiteLogo)
  const emails = useAppSelector(selectSiteEmails)
  const phones = useAppSelector(selectSitePhones)
  const socialLinks = useAppSelector(selectSiteSocialLinks)
  const logoSrc =
    resolveMediaUrl(siteLogo) || assetSrc(logoFallback)
  const serviceCatalog = useAppSelector((s) => s.services.items)
  const serviceLinks = serviceCatalog.map((service) => ({
    label: service.title,
    to: service.path,
  }))
  const LOCATION_ADDRESS = location.address || ''
  const compactSocial = socialLinks.length > 1

  return (
    <footer className="site-footer">
      <div className="site-footer__shell">
        <div className="site-footer__main">
          <div className="site-footer__brand-block">
            <Link className="site-footer__brand" href="/">
              <img className="site-footer__logo" src={logoSrc} alt="" />
              <span className="site-footer__brand-text">
                <span className="site-footer__brand-name">{siteName}</span>
                <span className="site-footer__brand-tag">
                  Built to last, not just to ship
                </span>
              </span>
            </Link>
            <p className="site-footer__description">
              Headquartered at {LOCATION_ADDRESS}. We serve US clients onshore and
              offshore, with delivery teams in Pakistan and Dubai.
            </p>
            {socialLinks.length > 0 ? (
              <div className="site-footer__socials">
                {socialLinks.map((item) => (
                  <SocialLink
                    key={`${item.platform}-${item.url}`}
                    item={item}
                    compact={compactSocial}
                  />
                ))}
              </div>
            ) : null}
          </div>

          <div className="site-footer__column">
            <h3 className="site-footer__heading">Quick Links</h3>
            <ul className="site-footer__list site-footer__list--bullets">
              {quickLinks.map((link) => (
                <li key={link.label} className="site-footer__list-item">
                  <FooterNavLink link={link} />
                </li>
              ))}
            </ul>
          </div>

          <div className="site-footer__column">
            <h3 className="site-footer__heading">Our Services</h3>
            <ul className="site-footer__list site-footer__list--bullets">
              {serviceLinks.map((link) => (
                <li key={link.label} className="site-footer__list-item">
                  <FooterNavLink link={link} />
                </li>
              ))}
            </ul>
          </div>

          <div className="site-footer__column">
            <h3 className="site-footer__heading">Contact Us</h3>
            <dl className="site-footer__contact">
              <div className="site-footer__contact-item">
                <dt>
                  <span className="site-footer__dot" aria-hidden="true" />
                  <span>Address</span>
                </dt>
                <dd>{LOCATION_ADDRESS}</dd>
              </div>
              {emails.map((email) => (
                <div key={email} className="site-footer__contact-item">
                  <dt>
                    <span className="site-footer__dot" aria-hidden="true" />
                    <span>Email</span>
                  </dt>
                  <dd>
                    <a
                      className="site-footer__contact-link"
                      href={`mailto:${email}`}
                    >
                      {email}
                    </a>
                  </dd>
                </div>
              ))}
              {phones.map((phone) => (
                <div key={phone} className="site-footer__contact-item">
                  <dt>
                    <span className="site-footer__dot" aria-hidden="true" />
                    <span>Phone</span>
                  </dt>
                  <dd>
                    <a
                      className="site-footer__contact-link"
                      href={`tel:${phoneToTel(phone)}`}
                    >
                      {phone}
                    </a>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <div className="site-footer__bottom">
          <p className="site-footer__copy">
            <AppIcon
              icon="mdi:copyright"
              className="site-footer__copy-icon"
              size={16}
            />
            <span>
              All rights reserved {new Date().getFullYear()} {siteName} —{' '}
              <span className="text-italic">
                built to last, not just to ship.
              </span>
            </span>
          </p>
          <nav aria-label="Legal pages">
            <ul className="site-footer__meta site-footer__meta--legal">
              {legalLinks.map((link, i) => (
                <li key={link.to} className="site-footer__meta-legal-item">
                  {i > 0 && (
                    <span className="site-footer__meta-sep" aria-hidden="true">
                      <span className="site-footer__dot" />
                    </span>
                  )}
                  <Link href={link.to} className="site-footer__meta-legal-link">
                    {link.label}
                  </Link>
                </li>
              ))}
              <li className="site-footer__meta-legal-item">
                <span className="site-footer__meta-sep" aria-hidden="true">
                  <span className="site-footer__dot" />
                </span>
                <button
                  type="button"
                  className="site-footer__meta-legal-link site-footer__cookie-btn"
                  onClick={openPreferences}
                >
                  Cookie settings
                </button>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  )
}
