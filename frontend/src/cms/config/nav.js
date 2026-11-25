/**
 * CMS sidebar navigation — matches Mongo content + API resources.
 */
export const cmsNavGroups = [
  {
    id: 'overview',
    label: 'Overview',
    items: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        href: '/cms',
        icon: 'lucide:layout-dashboard',
        exact: true,
      },
    ],
  },
  {
    id: 'pages',
    label: 'Pages / Content',
    items: [
      {
        id: 'home',
        label: 'Home',
        href: '/cms/content/home',
        icon: 'lucide:home',
      },
      {
        id: 'about',
        label: 'About',
        href: '/cms/content/about',
        icon: 'lucide:building-2',
      },
      {
        id: 'work',
        label: 'Work',
        href: '/cms/content/work',
        icon: 'lucide:briefcase',
      },
      {
        id: 'careers',
        label: 'Careers',
        href: '/cms/content/careers',
        icon: 'lucide:users',
      },
      {
        id: 'location',
        label: 'Contact / Location',
        href: '/cms/content/location',
        icon: 'lucide:map-pinned',
      },
      {
        id: 'industries',
        label: 'Industries',
        href: '/cms/content/industries',
        icon: 'lucide:factory',
      },
    ],
  },
  {
    id: 'catalog',
    label: 'Catalog',
    items: [
      {
        id: 'services',
        label: 'Services',
        href: '/cms/services',
        icon: 'lucide:layers',
      },
      {
        id: 'roles',
        label: 'Open Roles',
        href: '/cms/roles',
        icon: 'lucide:badge-check',
      },
    ],
  },
  {
    id: 'legal',
    label: 'Legal',
    items: [
      {
        id: 'faq',
        label: 'FAQ',
        href: '/cms/legal/faq',
        icon: 'lucide:circle-help',
      },
      {
        id: 'privacy',
        label: 'Privacy',
        href: '/cms/legal/privacy',
        icon: 'lucide:shield',
      },
      {
        id: 'terms',
        label: 'Terms',
        href: '/cms/legal/terms',
        icon: 'lucide:file-text',
      },
      {
        id: 'cookies',
        label: 'Cookies',
        href: '/cms/legal/cookies',
        icon: 'lucide:cookie',
      },
    ],
  },
  {
    id: 'inbox',
    label: 'Inbox',
    items: [
      {
        id: 'leads',
        label: 'Leads',
        href: '/cms/leads',
        icon: 'lucide:inbox',
      },
    ],
  },
  {
    id: 'media',
    label: 'Media',
    items: [
      {
        id: 'library',
        label: 'Media Library',
        href: '/cms/media',
        icon: 'lucide:image',
      },
    ],
  },
  {
    id: 'system',
    label: 'System',
    items: [
      {
        id: 'settings',
        label: 'Settings',
        href: '/cms/settings',
        icon: 'lucide:settings',
      },
      {
        id: 'users',
        label: 'Users',
        href: '/cms/users',
        icon: 'lucide:user-cog',
      },
    ],
  },
]

export function flattenNavItems(groups = cmsNavGroups) {
  return groups.flatMap((group) =>
    group.items.flatMap((item) =>
      item.children?.length ? [item, ...item.children] : [item]
    )
  )
}

/** Resolve the best matching nav item for the current pathname. */
export function findActiveNavItem(pathname) {
  const items = flattenNavItems()
  const exact = items.find((item) => item.exact && item.href === pathname)
  if (exact) return exact

  // Prefer longest href match so /cms/content/home/hero wins over /cms/content/home
  const matches = items
    .filter((item) => {
      if (item.exact) return false
      if (pathname === item.href) return true
      // Avoid parent "/cms/content/home" matching child "/cms/content/home/hero"
      // when a longer child href also exists — length sort handles that.
      return pathname.startsWith(`${item.href}/`) || pathname === item.href
    })
    .sort((a, b) => b.href.length - a.href.length)

  return matches[0] || null
}

export function getPageTitle(pathname) {
  const active = findActiveNavItem(pathname)
  return active?.label || 'CMS'
}

/**
 * Breadcrumb trail for the CMS header.
 * Example: Dashboard / Home  (no nav group labels)
 */
export function getBreadcrumbs(pathname) {
  if (!pathname || pathname === '/cms') {
    return [{ label: 'Dashboard' }]
  }

  const active = findActiveNavItem(pathname)
  const pageLabel = active?.label || getPageTitle(pathname)

  return [
    { label: 'Dashboard', href: '/cms' },
    { label: pageLabel },
  ]
}
