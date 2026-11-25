/**
 * Iconify icons per FAQ section id — shared by public FAQ and CMS editor.
 * Leave section.icon blank to use these defaults.
 */
export const FAQ_ICONS = {
  'what-does-bladefin-do': 'lucide:briefcase-business',
  'consult-or-implement': 'lucide:layers',
  'platforms-and-technologies': 'lucide:layout-grid',
  'microsoft-salesforce-partner': 'lucide:badge-check',
  'location-and-delivery': 'lucide:map-pinned',
  'us-enterprises': 'lucide:building-2',
  pricing: 'lucide:circle-dollar-sign',
  'stalled-project': 'lucide:refresh-cw',
  'post-golive-support': 'lucide:headset',
  'get-started': 'lucide:rocket',
}

export const FAQ_ICON_FALLBACK = 'lucide:circle-help'

function icon(id, label) {
  return { icon: `lucide:${id}`, label, id }
}

/**
 * FAQ-focused Iconify (Lucide) catalog — only icons that fit FAQ topics
 * (services, delivery, pricing, support, trust). No decorative / UI clutter.
 */
export const FAQ_ICON_GROUPS = [
  {
    id: 'faq-defaults',
    label: 'FAQ defaults',
    icons: [
      icon('briefcase-business', 'Briefcase'),
      icon('layers', 'Layers'),
      icon('layout-grid', 'Grid'),
      icon('badge-check', 'Badge check'),
      icon('map-pinned', 'Map pin'),
      icon('building-2', 'Building'),
      icon('circle-dollar-sign', 'Pricing'),
      icon('refresh-cw', 'Refresh'),
      icon('headset', 'Headset'),
      icon('rocket', 'Rocket'),
      icon('circle-help', 'Help'),
    ],
  },
  {
    id: 'questions',
    label: 'Questions & answers',
    icons: [
      icon('circle-help', 'Help'),
      icon('message-circle-question', 'Question'),
      icon('messages-square', 'Messages'),
      icon('message-circle', 'Chat'),
      icon('info', 'Info'),
      icon('book-open', 'Guide'),
      icon('file-question', 'File Q&A'),
      icon('lightbulb', 'Idea'),
      icon('list-checks', 'Checklist'),
    ],
  },
  {
    id: 'services',
    label: 'Services & delivery',
    icons: [
      icon('briefcase', 'Briefcase'),
      icon('briefcase-business', 'Business'),
      icon('layers', 'Layers'),
      icon('layout-grid', 'Platforms'),
      icon('blocks', 'Blocks'),
      icon('puzzle', 'Solutions'),
      icon('workflow', 'Workflow'),
      icon('cog', 'Configure'),
      icon('settings-2', 'Settings'),
      icon('package', 'Package'),
      icon('boxes', 'Boxes'),
      icon('clipboard-list', 'Scope'),
      icon('file-check-2', 'Deliverable'),
      icon('kanban', 'Delivery'),
      icon('target', 'Goals'),
      icon('milestone', 'Milestone'),
      icon('flag', 'Launch'),
      icon('rocket', 'Get started'),
      icon('zap', 'Fast start'),
      icon('play', 'Kickoff'),
    ],
  },
  {
    id: 'support',
    label: 'Support & people',
    icons: [
      icon('headset', 'Support'),
      icon('life-buoy', 'Help desk'),
      icon('heart-handshake', 'Partner'),
      icon('handshake', 'Handshake'),
      icon('users', 'Team'),
      icon('user-check', 'Advisor'),
      icon('user-cog', 'Specialist'),
      icon('mail', 'Email'),
      icon('phone', 'Phone'),
      icon('phone-call', 'Call'),
      icon('calendar-check', 'Schedule'),
      icon('clock', 'Hours'),
      icon('timer', 'Response'),
      icon('refresh-cw', 'Ongoing'),
      icon('repeat', 'Retain'),
      icon('shield-check', 'Covered'),
      icon('thumbs-up', 'Satisfied'),
    ],
  },
  {
    id: 'business',
    label: 'Business & clients',
    icons: [
      icon('building-2', 'Enterprise'),
      icon('building', 'Company'),
      icon('factory', 'Industry'),
      icon('globe', 'Global'),
      icon('earth', 'Worldwide'),
      icon('map-pinned', 'Location'),
      icon('map-pin', 'Pin'),
      icon('map', 'Map'),
      icon('navigation', 'Regions'),
      icon('plane', 'Travel'),
      icon('truck', 'Logistics'),
      icon('store', 'Office'),
      icon('landmark', 'HQ'),
      icon('home', 'Remote'),
    ],
  },
  {
    id: 'pricing',
    label: 'Pricing & value',
    icons: [
      icon('circle-dollar-sign', 'Pricing'),
      icon('wallet', 'Budget'),
      icon('credit-card', 'Billing'),
      icon('banknote', 'Cost'),
      icon('receipt', 'Quote'),
      icon('calculator', 'Estimate'),
      icon('chart-line', 'ROI'),
      icon('trending-up', 'Growth'),
      icon('scale', 'Compare'),
      icon('badge-percent', 'Rate'),
    ],
  },
  {
    id: 'trust',
    label: 'Trust & partners',
    icons: [
      icon('badge-check', 'Verified'),
      icon('award', 'Award'),
      icon('trophy', 'Proven'),
      icon('star', 'Rated'),
      icon('shield', 'Secure'),
      icon('shield-check', 'Trusted'),
      icon('lock', 'Private'),
      icon('key', 'Access'),
      icon('circle-check', 'Approved'),
      icon('check-check', 'Validated'),
    ],
  },
  {
    id: 'platforms',
    label: 'Tech & platforms',
    icons: [
      icon('cloud', 'Cloud'),
      icon('cloud-cog', 'Cloud ops'),
      icon('server', 'Servers'),
      icon('database', 'Data'),
      icon('cpu', 'Systems'),
      icon('monitor', 'Apps'),
      icon('laptop', 'Software'),
      icon('smartphone', 'Mobile'),
      icon('wifi', 'Connected'),
      icon('plug', 'Integrate'),
      icon('cable', 'Connect'),
      icon('bot', 'Automation'),
      icon('sparkles', 'AI'),
      icon('code', 'Custom'),
      icon('git-branch', 'DevOps'),
      icon('component', 'Modules'),
    ],
  },
]

export const FAQ_ICON_OPTIONS = FAQ_ICON_GROUPS.flatMap((group) => group.icons)

/**
 * Resolve the Iconify id shown on the public FAQ (and CMS preview).
 * Explicit `icon` wins; otherwise map by section id; else fallback.
 */
export function resolveFaqIcon(sectionId, iconValue) {
  const custom = typeof iconValue === 'string' ? iconValue.trim() : ''
  if (custom) return custom
  if (sectionId && FAQ_ICONS[sectionId]) return FAQ_ICONS[sectionId]
  return FAQ_ICON_FALLBACK
}

/** True when the displayed icon comes from the section-id default map. */
export function isFaqIconDefault(sectionId, iconValue) {
  const custom = typeof iconValue === 'string' ? iconValue.trim() : ''
  return !custom
}
