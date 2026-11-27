'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import AppIcon from '../../components/AppIcon'
import { assetSrc } from '../../lib/asset'
import { resolveMediaUrl } from '../../lib/mediaUrl'
import logoFallback from '../../assets/bladefin-logo.png'
import { useAppSelector } from '../../store/hooks'
import {
  selectSiteLogo,
  selectSiteName,
} from '../../store/slices/siteSettingsSlice'
import {
  cmsNavGroups,
  filterNavGroupsByPermissions,
  findActiveNavItem,
  getFirstAllowedHref,
} from '../config/nav'
import { cmsCanAccessModule, getCmsPermissions, getCmsUser } from '../lib/cmsAuth'

function NavItem({ item, active, onNavigate }) {
  const pathname = usePathname()
  const hasChildren = Array.isArray(item.children) && item.children.length > 0
  const childActive = hasChildren
    ? item.children.some(
        (child) =>
          pathname === child.href || pathname.startsWith(`${child.href}/`)
      )
    : false
  const selfActive = active?.id === item.id && !childActive
  const branchActive = selfActive || childActive
  const [open, setOpen] = useState(branchActive)

  useEffect(() => {
    if (branchActive) setOpen(true)
  }, [branchActive])

  if (!hasChildren) {
    return (
      <li>
        <Link
          href={item.href}
          className={`cms-shell__link${selfActive ? ' is-active' : ''}`}
          aria-current={selfActive ? 'page' : undefined}
          onClick={onNavigate}
        >
          <AppIcon icon={item.icon} size={17} className="cms-shell__link-icon" />
          <span>{item.label}</span>
        </Link>
      </li>
    )
  }

  const parentExactActive =
    !childActive && (pathname === item.href || active?.id === item.id)

  return (
    <li className={`cms-shell__branch${open ? ' is-open' : ''}${branchActive ? ' is-active-branch' : ''}`}>
      <div className="cms-shell__branch-row">
        <Link
          href={item.href}
          className={`cms-shell__link cms-shell__link--parent${
            parentExactActive ? ' is-active' : ''
          }`}
          aria-current={parentExactActive ? 'page' : undefined}
          onClick={onNavigate}
        >
          <AppIcon icon={item.icon} size={17} className="cms-shell__link-icon" />
          <span>{item.label}</span>
        </Link>
        <button
          type="button"
          className="cms-shell__branch-toggle"
          aria-expanded={open}
          aria-label={`${open ? 'Collapse' : 'Expand'} ${item.label}`}
          onClick={() => setOpen((value) => !value)}
        >
          <AppIcon
            icon={open ? 'lucide:chevron-down' : 'lucide:chevron-right'}
            size={14}
          />
        </button>
      </div>

      {open && (
        <ul className="cms-shell__sublist">
          {item.children.map((child) => {
            const isChildActive =
              pathname === child.href || pathname.startsWith(`${child.href}/`)
            return (
              <li key={child.id}>
                <Link
                  href={child.href}
                  className={`cms-shell__sublink${isChildActive ? ' is-active' : ''}`}
                  aria-current={isChildActive ? 'page' : undefined}
                  onClick={onNavigate}
                >
                  <AppIcon
                    icon={child.icon}
                    size={15}
                    className="cms-shell__link-icon"
                  />
                  <span>{child.label}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </li>
  )
}

export default function CmsSidebar({ onNavigate }) {
  const pathname = usePathname()
  const siteName = useAppSelector(selectSiteName)
  const siteLogo = useAppSelector(selectSiteLogo)
  const logoSrc = resolveMediaUrl(siteLogo) || assetSrc(logoFallback)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    function refresh() {
      setTick((value) => value + 1)
    }
    window.addEventListener('cms:auth-expired', refresh)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener('cms:auth-expired', refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [])

  const { groups, homeHref, canDashboard } = useMemo(() => {
    void tick
    const permissions = getCmsPermissions(getCmsUser())
    const filtered = filterNavGroupsByPermissions(cmsNavGroups, permissions)
    return {
      groups: filtered,
      homeHref: getFirstAllowedHref(permissions, cmsNavGroups),
      canDashboard: cmsCanAccessModule('dashboard', getCmsUser()),
    }
  }, [tick, pathname])

  const active = findActiveNavItem(pathname, groups)

  return (
    <aside className="cms-shell__sidebar" aria-label="CMS navigation">
      <Link
        href={canDashboard ? '/cms' : homeHref}
        className="cms-shell__brand"
        onClick={onNavigate}
      >
        <img className="cms-shell__logo" src={logoSrc} alt="" />
        <span className="cms-shell__brand-text">
          <span className="cms-shell__brand-name">{siteName}</span>
          <span className="cms-shell__brand-tag">
            Built to last, not just to ship
          </span>
        </span>
      </Link>

      <nav className="cms-shell__nav">
        {groups.map((group) => (
          <div key={group.id} className="cms-shell__group">
            <p className="cms-shell__group-label">{group.label}</p>
            <ul className="cms-shell__list">
              {group.items.map((item) => (
                <NavItem
                  key={item.id}
                  item={item}
                  active={active}
                  onNavigate={onNavigate}
                />
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="cms-shell__sidebar-foot">
        <p className="cms-shell__copyright">
          © {new Date().getFullYear()} Bladefin Technologies
        </p>
      </div>
    </aside>
  )
}
