/**
 * Fallback quick-fill cards — mirrors backend/src/config/demoAccounts.js.
 * Prefer GET /auth/demo-accounts so Railway always matches seeded staff/roles.
 */
export const DEMO_PASSWORD = 'DemoPass123!'

export const CMS_DEMO_ACCOUNTS = [
  {
    key: 'admin',
    label: 'Administrator',
    email: 'admin@bladefin.demo',
    password: DEMO_PASSWORD,
    icon: 'lucide:shield',
    accent: '#8b5cf6',
  },
  {
    key: 'editor',
    label: 'Editor',
    email: 'editor@bladefin.demo',
    password: DEMO_PASSWORD,
    icon: 'lucide:pencil-line',
    accent: '#3b82f6',
  },
  {
    key: 'viewer',
    label: 'Viewer',
    email: 'viewer@bladefin.demo',
    password: DEMO_PASSWORD,
    icon: 'lucide:eye',
    accent: '#64748b',
  },
  {
    key: 'hr',
    label: 'HR Administrator',
    email: 'hr@bladefin.demo',
    password: DEMO_PASSWORD,
    icon: 'lucide:users',
    accent: '#f97316',
  },
  {
    key: 'media',
    label: 'Media Specialist',
    email: 'media@bladefin.demo',
    password: DEMO_PASSWORD,
    icon: 'lucide:image',
    accent: '#22c55e',
  },
  {
    key: 'inbox',
    label: 'Inbox Manager',
    email: 'inbox@bladefin.demo',
    password: DEMO_PASSWORD,
    icon: 'lucide:inbox',
    accent: '#0a8a8f',
  },
]
