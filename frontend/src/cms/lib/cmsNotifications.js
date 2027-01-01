/**
 * CMS notification store — localStorage-backed, event-driven.
 * Dispatches 'cms:notifications-updated' on every mutation so any
 * subscriber (bell badge, drawer) can re-render synchronously.
 */

const STORAGE_KEY = 'bladefin_cms_notifications'
const MAX_ITEMS = 60

export const NOTIF_TYPES = {
  MAILBOX: 'mailbox',
  LEADS: 'leads',
  SYSTEM: 'system',
}

/** Parse mail:/lead: dedupe keys into resource ids. */
export function resourceIdFromNotification(item = {}) {
  const key = String(item.dedupeKey || '')
  if (key.startsWith('mail:') || key.startsWith('lead-mail:')) {
    return { kind: 'mail', id: key.replace(/^lead-mail:|^mail:/, '') }
  }
  if (key.startsWith('lead:')) {
    return { kind: 'lead', id: key.slice(5) }
  }
  return { kind: null, id: '' }
}

/** Default destination when a notification is clicked. */
export function hrefForNotification(item = {}) {
  const resource = resourceIdFromNotification(item)
  if (resource.kind === 'mail' && resource.id) {
    return `/cms/inbox?message=${encodeURIComponent(resource.id)}`
  }
  if (resource.kind === 'lead' && resource.id) {
    return `/cms/leads?lead=${encodeURIComponent(resource.id)}`
  }
  if (item.href) return item.href
  if (item.type === NOTIF_TYPES.MAILBOX) return '/cms/inbox'
  if (item.type === NOTIF_TYPES.LEADS) return '/cms/leads'
  return '/cms'
}

function emit() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('cms:notifications-updated'))
  }
}

export function getNotifications() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
  } catch {
    return []
  }
}

function persist(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, MAX_ITEMS)))
  } catch {
    // quota exceeded — ignore
  }
}

/**
 * Remove legacy "Mailbox synced / sync complete" summary rows, and
 * move misclassified email rows (lead-mail:*) back into Mailbox.
 */
export function pruneLegacySyncNotifications() {
  const current = getNotifications()
  let changed = false
  const cleaned = []

  for (const n of current) {
    const title = String(n.title || '')
    const body = String(n.body || '')
    if (title === 'Mailbox synced') {
      changed = true
      continue
    }
    if (/mailbox sync complete/i.test(body)) {
      changed = true
      continue
    }
    if (/^\d+\s+new lead/i.test(title)) {
      changed = true
      continue
    }

    const key = String(n.dedupeKey || '')
    // Emails mistakenly filed under Leads → Mailbox
    if (
      key.startsWith('lead-mail:') ||
      (n.type === NOTIF_TYPES.LEADS && key.startsWith('mail:'))
    ) {
      changed = true
      cleaned.push({
        ...n,
        type: NOTIF_TYPES.MAILBOX,
        href: '/cms/inbox',
        dedupeKey: key.replace(/^lead-mail:/, 'mail:'),
      })
      continue
    }

    cleaned.push(n)
  }

  if (!changed && cleaned.length === current.length) return
  persist(cleaned)
  emit()
}

/**
 * Push a new notification. Returns the created item (or null if deduped).
 * @param {{ type?: string, title: string, body?: string, href?: string, dedupeKey?: string, read?: boolean, timestamp?: string }} opts
 */
export function pushNotification({
  type,
  title,
  body,
  href,
  dedupeKey,
  read = false,
  timestamp,
}) {
  const resolvedType = type || NOTIF_TYPES.SYSTEM
  const key = dedupeKey ? String(dedupeKey) : ''
  const current = getNotifications()
  if (key && current.some((n) => n.dedupeKey === key)) {
    return null
  }

  const item = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type: resolvedType,
    title: String(title || ''),
    body: String(body || ''),
    href: href || hrefForNotification({ type: resolvedType }),
    dedupeKey: key || undefined,
    timestamp: timestamp || new Date().toISOString(),
    read: Boolean(read),
  }
  const updated = [item, ...current]
  persist(updated)
  emit()
  return item
}

function fromLabel(from) {
  if (!from) return 'Unknown sender'
  return String(from.name || from.address || 'Unknown sender').trim()
}

function pushMailboxMessageNotification(message, { read = false } = {}) {
  if (!message) return null
  const id = String(message.id || message._id || '')
  if (!id) return null

  const subject = String(message.subject || '(no subject)').trim()
  const from = fromLabel(message.from)
  const snippet = String(message.snippet || '')
    .replace(/\s+/g, ' ')
    .trim()
  const body = snippet ? `${from} — ${snippet}` : `From ${from}`
  const date = message.date ? new Date(message.date).toISOString() : undefined

  // Inbox emails always belong in the Mailbox filter.
  // Lead form submissions are added separately via ensureLeadNotifications.
  return pushNotification({
    type: NOTIF_TYPES.MAILBOX,
    title: subject,
    body,
    href: '/cms/inbox',
    dedupeKey: `mail:${id}`,
    read,
    timestamp: date,
  })
}

/**
 * Create one notification per newly synced inbox message.
 */
export function notifyNewMailboxMessages(messages = []) {
  if (!Array.isArray(messages) || !messages.length) return 0

  let created = 0
  for (const message of messages) {
    if (!message || (message.folder && message.folder !== 'inbox')) continue
    const item = pushMailboxMessageNotification(message, { read: false })
    if (item) created += 1
  }
  return created
}

/**
 * Keep the drawer populated with current inbox mail (unread first).
 * Safe to call on every load — dedupeKey prevents duplicates.
 */
export function ensureMailboxNotifications(messages = [], { limit = 25 } = {}) {
  if (!Array.isArray(messages) || !messages.length) return 0

  const inbox = messages.filter(
    (m) => m && (!m.folder || m.folder === 'inbox'),
  )
  const unread = inbox.filter((m) => !m.seen)
  const picked = (unread.length ? unread : inbox).slice(0, limit)
  if (!picked.length) return 0

  syncMailboxNotificationReadState(inbox)

  const current = getNotifications()
  const existingKeys = new Set(
    current.map((n) => n.dedupeKey).filter(Boolean),
  )
  const additions = []

  for (const message of picked) {
    const id = String(message.id || message._id || '')
    if (!id) continue
    const key = `mail:${id}`
    if (
      existingKeys.has(key) ||
      existingKeys.has(`lead-mail:${id}`)
    ) {
      continue
    }

    const subject = String(message.subject || '(no subject)').trim()
    const from = fromLabel(message.from)
    const snippet = String(message.snippet || '')
      .replace(/\s+/g, ' ')
      .trim()
    additions.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type: NOTIF_TYPES.MAILBOX,
      title: subject,
      body: snippet ? `${from} — ${snippet}` : `From ${from}`,
      href: '/cms/inbox',
      dedupeKey: key,
      timestamp: message.date
        ? new Date(message.date).toISOString()
        : new Date().toISOString(),
      read: Boolean(message.seen),
    })
  }

  if (!additions.length) return 0
  persist([...additions, ...current])
  emit()
  return additions.length
}

/**
 * Create one notification per newly arrived lead.
 */
export function notifyNewLeads(leads = [], { read = false } = {}) {
  if (!Array.isArray(leads) || !leads.length) return 0

  let created = 0
  for (const lead of leads) {
    if (!lead) continue
    const id = String(lead._id || lead.id || '')
    if (!id) continue

    const name = String(lead.name || 'New lead').trim()
    const service = String(lead.service || '').trim()
    const message = String(lead.message || '')
      .replace(/\s+/g, ' ')
      .trim()
    const email = String(lead.email || '').trim()

    const title = service ? `${name} · ${service}` : name
    const parts = []
    if (email) parts.push(email)
    if (message) parts.push(message)
    else parts.push('New contact enquiry submitted.')

    const item = pushNotification({
      type: NOTIF_TYPES.LEADS,
      title,
      body: parts.join(' — '),
      href: '/cms/leads',
      dedupeKey: `lead:${id}`,
      read,
      timestamp: lead.createdAt
        ? new Date(lead.createdAt).toISOString()
        : undefined,
    })
    if (item) created += 1
  }
  return created
}

/**
 * Keep Leads tab populated with current new/unreviewed leads.
 */
export function ensureLeadNotifications(leads = [], { limit = 20 } = {}) {
  if (!Array.isArray(leads) || !leads.length) return 0
  syncLeadNotificationReadState(leads)
  const fresh = leads
    .filter((lead) => String(lead?.status || 'new') === 'new')
    .slice(0, limit)
  if (!fresh.length) return 0

  const current = getNotifications()
  const existingKeys = new Set(
    current.map((n) => n.dedupeKey).filter(Boolean),
  )
  const additions = []

  for (const lead of fresh) {
    const id = String(lead._id || lead.id || '')
    if (!id) continue
    const key = `lead:${id}`
    if (existingKeys.has(key)) continue

    const name = String(lead.name || 'New lead').trim()
    const service = String(lead.service || '').trim()
    const message = String(lead.message || '')
      .replace(/\s+/g, ' ')
      .trim()
    const email = String(lead.email || '').trim()
    const parts = []
    if (email) parts.push(email)
    if (message) parts.push(message)
    else parts.push('New contact enquiry submitted.')

    additions.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type: NOTIF_TYPES.LEADS,
      title: service ? `${name} · ${service}` : name,
      body: parts.join(' — '),
      href: '/cms/leads',
      dedupeKey: key,
      timestamp: lead.createdAt
        ? new Date(lead.createdAt).toISOString()
        : new Date().toISOString(),
      read: false,
    })
  }

  if (!additions.length) return 0
  persist([...additions, ...current])
  emit()
  return additions.length
}

function setNotificationReadByKeys(keys, read) {
  const keySet = new Set((keys || []).map((key) => String(key || '')).filter(Boolean))
  if (!keySet.size) return false

  let changed = false
  const updated = getNotifications().map((item) => {
    if (!keySet.has(String(item.dedupeKey || ''))) return item
    if (Boolean(item.read) === Boolean(read)) return item
    changed = true
    return { ...item, read: Boolean(read) }
  })
  if (!changed) return false
  persist(updated)
  emit()
  return true
}

/** Mark the mailbox notification for this message as read. */
export function markMailboxNotificationRead(id) {
  const value = String(id || '').trim()
  if (!value) return false
  return setNotificationReadByKeys([`mail:${value}`, `lead-mail:${value}`], true)
}

/** Restore unread on the matching mailbox notification. */
export function markMailboxNotificationUnread(id) {
  const value = String(id || '').trim()
  if (!value) return false
  return setNotificationReadByKeys([`mail:${value}`, `lead-mail:${value}`], false)
}

/** Mark the lead notification for this enquiry as read. */
export function markLeadNotificationRead(id) {
  const value = String(id || '').trim()
  if (!value) return false
  return setNotificationReadByKeys([`lead:${value}`], true)
}

/** If inbox mail is already seen, mark the matching notification read. */
export function syncMailboxNotificationReadState(messages = []) {
  if (!Array.isArray(messages) || !messages.length) return false
  const seenIds = new Set()
  for (const message of messages) {
    if (!message?.seen) continue
    const id = String(message.id || message._id || '')
    if (id) seenIds.add(id)
  }
  if (!seenIds.size) return false

  let changed = false
  const updated = getNotifications().map((item) => {
    if (item.read) return item
    const resource = resourceIdFromNotification(item)
    if (resource.kind === 'mail' && seenIds.has(resource.id)) {
      changed = true
      return { ...item, read: true }
    }
    return item
  })
  if (!changed) return false
  persist(updated)
  emit()
  return true
}

/** If a lead is no longer New, mark the matching notification read. */
export function syncLeadNotificationReadState(leads = []) {
  if (!Array.isArray(leads) || !leads.length) return false
  const readIds = new Set()
  for (const lead of leads) {
    if (String(lead?.status || 'new') === 'new') continue
    const id = String(lead._id || lead.id || '')
    if (id) readIds.add(id)
  }
  if (!readIds.size) return false

  let changed = false
  const updated = getNotifications().map((item) => {
    if (item.read) return item
    const resource = resourceIdFromNotification(item)
    if (resource.kind === 'lead' && readIds.has(resource.id)) {
      changed = true
      return { ...item, read: true }
    }
    return item
  })
  if (!changed) return false
  persist(updated)
  emit()
  return true
}

export function markRead(id) {
  const updated = getNotifications().map((n) =>
    n.id === id ? { ...n, read: true } : n,
  )
  persist(updated)
  emit()
}

export function markAllRead() {
  const updated = getNotifications().map((n) => ({ ...n, read: true }))
  persist(updated)
  emit()
}

export function clearNotifications() {
  persist([])
  emit()
}

export function getUnreadCount(filter) {
  const all = getNotifications()
  const unread = all.filter((n) => !n.read)
  if (!filter || filter === 'all') return unread.length
  return unread.filter((n) => n.type === filter).length
}
