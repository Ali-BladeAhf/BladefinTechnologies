/**
 * Demo quick-fill accounts (seeded by seedRbac / ensureRbacSeed on boot).
 * Labels match Access Roles names used in the CMS dashboard.
 */
export const DEMO_PASSWORD = 'DemoPass123!'

/**
 * Six quick-fill cards: Administrator + five staff roles aligned to CMS modules.
 * roleSlug must exist in system or DUMMY_ROLE_SEEDS.
 */
export const DEMO_QUICK_FILL = [
  {
    key: 'admin',
    label: 'Administrator',
    name: 'CMS Administrator',
    email: 'admin@bladefin.demo',
    roleSlug: 'admin',
    icon: 'lucide:shield',
    accent: '#8b5cf6',
  },
  {
    key: 'editor',
    label: 'Editor',
    name: 'CMS Editor',
    email: 'editor@bladefin.demo',
    roleSlug: 'editor',
    icon: 'lucide:pencil-line',
    accent: '#3b82f6',
  },
  {
    key: 'viewer',
    label: 'Viewer',
    name: 'CMS Viewer',
    email: 'viewer@bladefin.demo',
    roleSlug: 'viewer',
    icon: 'lucide:eye',
    accent: '#64748b',
  },
  {
    key: 'hr',
    label: 'HR Administrator',
    name: 'CMS HR Administrator',
    email: 'hr@bladefin.demo',
    roleSlug: 'hr-administrator',
    icon: 'lucide:users',
    accent: '#f97316',
  },
  {
    key: 'media',
    label: 'Media Specialist',
    name: 'CMS Media Specialist',
    email: 'media@bladefin.demo',
    roleSlug: 'media-specialist',
    icon: 'lucide:image',
    accent: '#22c55e',
  },
  {
    key: 'inbox',
    label: 'Inbox Manager',
    name: 'CMS Inbox Manager',
    email: 'inbox@bladefin.demo',
    roleSlug: 'inbox-manager',
    icon: 'lucide:inbox',
    accent: '#0a8a8f',
  },
]

/** @deprecated use DEMO_QUICK_FILL — kept for older imports */
export const DEMO_ADMIN = DEMO_QUICK_FILL[0]
export const DEMO_STAFF_SEEDS = DEMO_QUICK_FILL.slice(1)

export function getDemoQuickFillPublic() {
  return DEMO_QUICK_FILL.map((account) => ({
    key: account.key,
    label: account.label,
    name: account.name,
    email: account.email,
    password: DEMO_PASSWORD,
    icon: account.icon,
    accent: account.accent,
    roleSlug: account.roleSlug,
  }))
}
