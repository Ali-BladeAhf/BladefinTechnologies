/**
 * CMS sidebar navigation — matches Mongo content + API resources.
 * `module` gates visibility via any of read/write/execute on that module.
 */

/** Longest-prefix wins. Used for AuthGate route checks. */
export const CMS_PATH_MODULES = [
  ['/cms/access-roles', 'roles'],
  ['/cms/users', 'users'],
  ['/cms/settings', 'settings'],
  ['/cms/media', 'media'],
  ['/cms/inbox', 'leads'],
  ['/cms/leads', 'leads'],
  ['/cms/applications', 'applications'],
  ['/cms/services', 'services'],
  ['/cms/roles', 'jobs'],
  ['/cms/legal', 'legal'],
  ['/cms/content/home', 'home'],
  ['/cms/content/about', 'about'],
  ['/cms/content/work', 'work'],
  ['/cms/content/industries', 'industries'],
  ['/cms/content/contact', 'contact'],
  ['/cms/content/location', 'contact'],
  ['/cms/content/careers', 'careers'],
  ['/cms/content/consultation', 'home'],
  ['/cms/content/platforms', 'home'],
  ['/cms/content/our-services', 'home'],
  ['/cms/content/who-we-are', 'home'],
  ['/cms/content/why-choose-us', 'home'],
  ['/cms/content', 'home'],
]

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
        id: 'mailbox',
        label: 'Mailbox',
        href: '/cms/inbox',
        icon: 'lucide:mail',
        module: 'leads',
      },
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

function canAccessModule(permissions, module) {
  if (!module) return true
  const allowed = Array.isArray(permissions) ? permissions : []
  return ['read', 'write', 'execute'].some((action) =>
    allowed.includes(`${module}.${action}`),
  )
}

function filterNavItem(item, permissions) {
  if (!canAccessModule(permissions, item.module)) return null
  if (!item.children?.length) return item
  const children = item.children
    .map((child) => filterNavItem(child, permissions))
    .filter(Boolean)
  return { ...item, children }
}

export function filterNavGroupsByPermissions(groups = cmsNavGroups, permissions = []) {
  return groups
    .map((group) => ({
      ...group,
      items: group.items
        .map((item) => filterNavItem(item, permissions))
        .filter(Boolean),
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

/**
 * Module required for a CMS path.
 * - `null` → any signed-in user (e.g. change-password)
 * - `'__denied__'` → no matching module; block non-admin
 * - otherwise a module key like `media`
 */
export function getRequiredModuleForPath(pathname = '') {
  const path = typeof pathname === 'string' ? pathname : ''
  if (!path || path === '/cms' || path === '/cms/') return 'dashboard'

  // Unrestricted for any authenticated session
  if (path.startsWith('/cms/change-password')) return null

  // AuthGate-only routes (no shell) — no module gate while unauthenticated
  if (
    path.startsWith('/cms/forgot-password') ||
    path.startsWith('/cms/reset-password') ||
    path.startsWith('/cms/activate')
  ) {
    return null
  }

  const sorted = [...CMS_PATH_MODULES].sort((a, b) => b[0].length - a[0].length)
  for (const [prefix, module] of sorted) {
    if (path === prefix || path.startsWith(`${prefix}/`)) return module
  }

  const active = findActiveNavItem(path)
  if (active?.module) return active.module

  if (path.startsWith('/cms')) return '__denied__'
  return null
}

/** First sidebar href the user can open (falls back to /cms). */
export function getFirstAllowedHref(permissions = [], groups = cmsNavGroups) {
  const filtered = filterNavGroupsByPermissions(groups, permissions)
  const items = flattenNavItems(filtered)
  return items[0]?.href || '/cms'
}

export function getDashboardQuickLinks(permissions = []) {
  const candidates = [
    { href: '/cms/content/home', label: 'Edit home', module: 'home' },
    { href: '/cms/content/about', label: 'Edit about', module: 'about' },
    { href: '/cms/content/work', label: 'Edit work page', module: 'work' },
    { href: '/cms/content/careers', label: 'Edit careers', module: 'careers' },
    { href: '/cms/services', label: 'Manage services', module: 'services' },
    { href: '/cms/roles', label: 'Open roles', module: 'jobs' },
    { href: '/cms/inbox', label: 'Open mailbox', module: 'leads' },
    { href: '/cms/leads', label: 'View leads', module: 'leads' },
    { href: '/cms/media', label: 'Media library', module: 'media' },
    { href: '/cms/legal/faq', label: 'Edit FAQ', module: 'legal' },
    { href: '/cms/settings', label: 'Settings', module: 'settings' },
    { href: '/cms/access-roles', label: 'Access roles', module: 'roles' },
    { href: '/cms/users', label: 'Staff', module: 'users' },
  ]
  return candidates.filter((link) => canAccessModule(permissions, link.module))
}
