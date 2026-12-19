/**
 * Lucide icons for service cards, mega menu, and CMS.
 * Same Iconify Lucide set used across the CMS dashboard.
 */
import { FAQ_ICON_GROUPS, FAQ_ICON_OPTIONS } from './faqIcons'

export const SERVICE_ICONS = {
  'dynamics-365-erp': 'lucide:calculator',
  'dynamics-365-crm': 'lucide:users',
  'microsoft-power-platform': 'lucide:workflow',
  salesforce: 'lucide:cloud',
  'cloud-microsoft-copilot': 'lucide:cloud-cog',
  'ai-machine-learning': 'lucide:sparkles',
}

export const SERVICE_ICON_FALLBACK = 'lucide:layers'

const SERVICE_DEFAULT_ICONS = [
  { id: 'calculator', icon: 'lucide:calculator', label: 'Calculator' },
  { id: 'users', icon: 'lucide:users', label: 'Users' },
  { id: 'workflow', icon: 'lucide:workflow', label: 'Workflow' },
  { id: 'cloud', icon: 'lucide:cloud', label: 'Cloud' },
  { id: 'cloud-cog', icon: 'lucide:cloud-cog', label: 'Cloud ops' },
  { id: 'sparkles', icon: 'lucide:sparkles', label: 'AI' },
  { id: 'layers', icon: 'lucide:layers', label: 'Layers' },
]

export const SERVICE_ICON_GROUPS = [
  {
    id: 'service-defaults',
    label: 'Service defaults',
    icons: SERVICE_DEFAULT_ICONS,
  },
  ...FAQ_ICON_GROUPS,
]

export const SERVICE_ICON_OPTIONS = SERVICE_ICON_GROUPS.flatMap(
  (group) => group.icons,
)

export function resolveServiceIcon(slug, iconValue) {
  const custom = typeof iconValue === 'string' ? iconValue.trim() : ''
  if (custom) return custom
  if (slug && SERVICE_ICONS[slug]) return SERVICE_ICONS[slug]
  return SERVICE_ICON_FALLBACK
}

export function isServiceIconDefault(slug, iconValue) {
  const custom = typeof iconValue === 'string' ? iconValue.trim() : ''
  return !custom
}
