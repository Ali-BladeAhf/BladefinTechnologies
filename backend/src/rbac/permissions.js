/**
 * Dynamic RBAC catalog: modules × { read, write, execute }.
 * Role documents store a subset of these keys in MongoDB.
 */

export const RBAC_MODULES = [
  { key: 'dashboard', label: 'Dashboard', group: 'Overview' },
  { key: 'home', label: 'Home page', group: 'Pages' },
  { key: 'about', label: 'About page', group: 'Pages' },
  { key: 'work', label: 'Work page', group: 'Pages' },
  { key: 'industries', label: 'Industries page', group: 'Pages' },
  { key: 'contact', label: 'Contact page', group: 'Pages' },
  { key: 'careers', label: 'Careers page', group: 'Pages' },
  { key: 'services', label: 'Services', group: 'Catalog' },
  { key: 'jobs', label: 'Open Roles', group: 'Catalog' },
  { key: 'legal', label: 'Legal content', group: 'Legal' },
  { key: 'mailbox', label: 'Mailbox', group: 'Inbox' },
  { key: 'leads', label: 'Contact leads', group: 'Inbox' },
  { key: 'applications', label: 'Career applications', group: 'Inbox' },
  { key: 'media', label: 'Media library', group: 'Media' },
  { key: 'settings', label: 'Site settings', group: 'System' },
  { key: 'users', label: 'Staff', group: 'Roles & Staff' },
  { key: 'roles', label: 'Access roles', group: 'Roles & Staff' },
]

export const RBAC_ACTIONS = [
  { key: 'read', label: 'Read' },
  { key: 'write', label: 'Write' },
  { key: 'execute', label: 'Execute' },
]

function buildPermissions() {
  const list = []
  for (const mod of RBAC_MODULES) {
    for (const action of RBAC_ACTIONS) {
      list.push({
        key: `${mod.key}.${action.key}`,
        module: mod.key,
        moduleLabel: mod.label,
        action: action.key,
        actionLabel: action.label,
        label: `${action.label} ${mod.label}`,
        group: mod.group,
      })
    }
  }
  return list
}

export const PERMISSIONS = buildPermissions()
export const PERMISSION_KEYS = PERMISSIONS.map((item) => item.key)
export const ALL_PERMISSIONS = [...PERMISSION_KEYS]

/** Map older flat keys → new module.action keys (seed / upgrade safety). */
export const LEGACY_PERMISSION_MAP = {
  'dashboard.view': ['dashboard.read'],
  'pages.home.manage': ['home.read', 'home.write', 'home.execute'],
  'pages.about.manage': ['about.read', 'about.write', 'about.execute'],
  'pages.work.manage': ['work.read', 'work.write', 'work.execute'],
  'pages.industries.manage': [
    'industries.read',
    'industries.write',
    'industries.execute',
  ],
  'pages.contact.manage': ['contact.read', 'contact.write', 'contact.execute'],
  'pages.careers.manage': ['careers.read', 'careers.write', 'careers.execute'],
  'catalog.services.manage': [
    'services.read',
    'services.write',
    'services.execute',
  ],
  'catalog.jobs.manage': ['jobs.read', 'jobs.write', 'jobs.execute'],
  'legal.manage': ['legal.read', 'legal.write', 'legal.execute'],
  'inbox.mailbox.manage': ['mailbox.read', 'mailbox.write', 'mailbox.execute'],
  'inbox.leads.view': ['leads.read', 'leads.write'],
  'inbox.applications.view': ['applications.read', 'applications.write'],
  'media.manage': ['media.read', 'media.write', 'media.execute'],
  'settings.manage': ['settings.read', 'settings.write', 'settings.execute'],
  'users.manage': ['users.read', 'users.write', 'users.execute'],
  'roles.manage': ['roles.read', 'roles.write', 'roles.execute'],
}

function moduleKeys(module, actions = ['read', 'write', 'execute']) {
  return actions.map((action) => `${module}.${action}`)
}

/** Admin-only modules — never granted to Editor/Viewer/demo staff seeds. */
export const ADMIN_ONLY_MODULES = ['users', 'roles']

export const EDITOR_PERMISSIONS = RBAC_MODULES.filter(
  (mod) => !['users', 'roles', 'settings'].includes(mod.key),
).flatMap((mod) => moduleKeys(mod.key))

export const VIEWER_PERMISSIONS = RBAC_MODULES.filter(
  (mod) =>
    !['users', 'roles', 'settings', 'mailbox', 'leads', 'applications'].includes(
      mod.key,
    ),
).flatMap((mod) => moduleKeys(mod.key, ['read']))

export const HR_PERMISSIONS = [
  ...moduleKeys('dashboard', ['read']),
  ...moduleKeys('careers'),
  ...moduleKeys('jobs'),
  ...moduleKeys('mailbox'),
  ...moduleKeys('leads'),
  ...moduleKeys('applications'),
  ...moduleKeys('media', ['read', 'write']),
]

export const MEDIA_PERMISSIONS = [
  ...moduleKeys('dashboard', ['read']),
  ...moduleKeys('media'),
]

/**
 * Extra CMS roles — each set is intentionally different (no duplicates of Editor).
 * Seeded Administrator is the only role that includes users/roles by default.
 */
export const DUMMY_ROLE_SEEDS = [
  {
    name: 'HR Administrator',
    slug: 'hr-administrator',
    description:
      'Careers page, open roles, mailbox, applications, leads, and media uploads',
    permissions: HR_PERMISSIONS,
  },
  {
    name: 'Media Specialist',
    slug: 'media-specialist',
    description: 'Media library only (plus dashboard overview)',
    permissions: MEDIA_PERMISSIONS,
  },
  {
    name: 'Inbox Manager',
    slug: 'inbox-manager',
    description: 'Mailbox, leads, applications, and contact page edits',
    permissions: [
      ...moduleKeys('dashboard', ['read']),
      ...moduleKeys('contact', ['read', 'write']),
      ...moduleKeys('mailbox'),
      ...moduleKeys('leads'),
      ...moduleKeys('applications'),
    ],
  },
  {
    name: 'Pages Editor',
    slug: 'pages-editor',
    description: 'Website pages only (Home–Careers) with media uploads',
    permissions: [
      ...moduleKeys('dashboard', ['read']),
      ...moduleKeys('home'),
      ...moduleKeys('about'),
      ...moduleKeys('work'),
      ...moduleKeys('industries'),
      ...moduleKeys('contact'),
      ...moduleKeys('careers'),
      ...moduleKeys('media', ['read', 'write']),
    ],
  },
  {
    name: 'Catalog Manager',
    slug: 'catalog-manager',
    description: 'Services catalog and open roles only',
    permissions: [
      ...moduleKeys('dashboard', ['read']),
      ...moduleKeys('services'),
      ...moduleKeys('jobs'),
      ...moduleKeys('media', ['read']),
    ],
  },
  {
    name: 'Legal Editor',
    slug: 'legal-editor',
    description: 'FAQ, Privacy, Terms, and Cookies only',
    permissions: [
      ...moduleKeys('dashboard', ['read']),
      ...moduleKeys('legal'),
    ],
  },
  {
    name: 'Settings Manager',
    slug: 'settings-manager',
    description: 'Site settings only',
    permissions: [
      ...moduleKeys('dashboard', ['read']),
      ...moduleKeys('settings'),
    ],
  },
]

/**
 * Old slugs → a still-seeded slug (staff reassigned on ensure).
 * Only Administrator is seeded; leftover roles are deactivated/deleted instead.
 */
export const OBSOLETE_ROLE_REMAP = {}

export function isValidPermission(key) {
  return PERMISSION_KEYS.includes(String(key || ''))
}

export function normalizePermissionKey(key) {
  const value = String(key || '')
  if (isValidPermission(value)) return [value]
  return LEGACY_PERMISSION_MAP[value] || []
}

export function sanitizePermissions(list = []) {
  const unique = new Set()
  for (const item of list) {
    for (const key of normalizePermissionKey(item)) {
      unique.add(key)
    }
  }
  return [...unique]
}

export function modulePermissionKey(module, action) {
  return `${module}.${action}`
}

export function userCanAccessModule(permissions, module) {
  const list = Array.isArray(permissions) ? permissions : []
  return RBAC_ACTIONS.some((action) =>
    list.includes(modulePermissionKey(module, action.key)),
  )
}
