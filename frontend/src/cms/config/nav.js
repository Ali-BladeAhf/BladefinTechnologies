/**
 * CMS sidebar navigation — matches Mongo content + API resources.
 * `module` gates visibility via any of read/write/execute on that module.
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
        module: 'dashboard',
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
        module: 'home',
      },
      {
        id: 'about',
        label: 'About',
        href: '/cms/content/about',
        icon: 'lucide:building-2',
        module: 'about',
      },
      {
        id: 'work',
        label: 'Work',
        href: '/cms/content/work',
        icon: 'lucide:briefcase',
        module: 'work',
      },
      {
        id: 'industries',
        label: 'Industries',
        href: '/cms/content/industries',
        icon: 'lucide:factory',
        module: 'industries',
      },
      {
        id: 'contact',
        label: 'Contact',
        href: '/cms/content/contact',
        icon: 'lucide:map-pinned',
        module: 'contact',
      },
      {
        id: 'careers',
        label: 'Careers',
        href: '/cms/content/careers',
        icon: 'lucide:users',
        module: 'careers',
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
        module: 'services',
      },
      {
        id: 'roles',
        label: 'Open Roles',
        href: '/cms/roles',
        icon: 'lucide:badge-check',
        module: 'jobs',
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
        module: 'legal',
      },
      {
        id: 'privacy',
        label: 'Privacy',
        href: '/cms/legal/privacy',
        icon: 'lucide:shield',
        module: 'legal',
      },
      {
        id: 'terms',
        label: 'Terms',
        href: '/cms/legal/terms',
        icon: 'lucide:file-text',
        module: 'legal',
      },
      {
        id: 'cookies',
        label: 'Cookies',
        href: '/cms/legal/cookies',
        icon: 'lucide:cookie',
        module: 'legal',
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
        module: 'leads',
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
        module: 'media',
      },
    ],
  },
  {
    id: 'roles-staff',
    label: 'Roles & Staff',
    items: [
      {
        id: 'access-roles',
        label: 'Access Roles',
        href: '/cms/access-roles',
        icon: 'lucide:shield-check',
        module: 'roles',
      },
      {
        id: 'users',
        label: 'Staff',
        href: '/cms/users',
        icon: 'lucide:user-cog',
        module: 'users',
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
        module: 'settings',
      },
    ],
  },
]

export function filterNavGroupsByPermissions(groups = cmsNavGroups, permissions = []) {
  const allowed = new Set(permissions || [])
  const canModule = (module) =>
    !module ||
    ['read', 'write', 'execute'].some((action) =>
      allowed.has(`${module}.${action}`),
    )

  return groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => canModule(item.module)),
    }))
    .filter((group) => group.items.length > 0)
}

export function flattenNavItems(groups = cmsNavGroups) {
  return groups.flatMap((group) =>
    group.items.flatMap((item) =>
      item.children?.length ? [item, ...item.children] : [item],
    ),
  )
}

export function findActiveNavItem(pathname, groups = cmsNavGroups) {
  const items = flattenNavItems(groups)
  const exact = items.find((item) => item.exact && item.href === pathname)
  if (exact) return exact

  const matches = items
    .filter((item) => {
      if (item.exact) return false
      if (pathname === item.href) return true
      return pathname.startsWith(`${item.href}/`) || pathname === item.href
    })
    .sort((a, b) => b.href.length - a.href.length)

  return matches[0] || null
}

export function getPageTitle(pathname, groups = cmsNavGroups) {
  const active = findActiveNavItem(pathname, groups)
  return active?.label || 'CMS'
}

export function getBreadcrumbs(pathname, groups = cmsNavGroups) {
  if (!pathname || pathname === '/cms') {
    return [{ label: 'Dashboard' }]
  }

  if (pathname.startsWith('/cms/change-password')) {
    return [
      { label: 'Dashboard', href: '/cms' },
      { label: 'Change password' },
    ]
  }

  // Role permissions detail
  if (pathname.startsWith('/cms/access-roles/')) {
    return [
      { label: 'Dashboard', href: '/cms' },
      { label: 'Access Roles', href: '/cms/access-roles' },
      { label: 'Permissions' },
    ]
  }

  const active = findActiveNavItem(pathname, groups)
  const pageLabel = active?.label || getPageTitle(pathname, groups)

  return [
    { label: 'Dashboard', href: '/cms' },
    { label: pageLabel },
  ]
}

export function getRequiredModuleForPath(pathname = '') {
  const path = typeof pathname === 'string' ? pathname : ''
  if (!path || path === '/cms') return 'dashboard'
  // Any signed-in user can open change-password.
  if (path.startsWith('/cms/change-password')) return null
  if (path.startsWith('/cms/access-roles')) return 'roles'
  if (path.startsWith('/cms/users')) return 'users'
  const active = findActiveNavItem(path)
  return active?.module || null
}
