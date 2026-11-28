import { ImapFlow } from 'imapflow'
import { simpleParser } from 'mailparser'
import env from '../config/env.js'
import MailboxMessage from '../models/MailboxMessage.js'
import { isMailConfigured, sendMail } from './mailer.js'

const FOLDER_ALIASES = {
  gmail: {
    inbox: ['INBOX'],
    sent: ['[Gmail]/Sent Mail', '[Google Mail]/Sent Mail', 'Sent', 'INBOX.Sent'],
    drafts: ['[Gmail]/Drafts', '[Google Mail]/Drafts', 'Drafts', 'INBOX.Drafts'],
    archive: ['[Gmail]/All Mail', '[Google Mail]/All Mail', 'Archive'],
    trash: ['[Gmail]/Trash', '[Google Mail]/Trash', 'Trash', 'INBOX.Trash'],
  },
  microsoft: {
    inbox: ['INBOX', 'Inbox'],
    sent: ['Sent Items', 'Sent', 'INBOX.Sent'],
    drafts: ['Drafts', 'INBOX.Drafts'],
    archive: ['Archive', 'INBOX.Archive'],
    trash: ['Deleted Items', 'Trash', 'INBOX.Trash'],
  },
  imap: {
    inbox: ['INBOX'],
    sent: ['Sent', 'Sent Items', 'INBOX.Sent'],
    drafts: ['Drafts', 'INBOX.Drafts'],
    archive: ['Archive', 'INBOX.Archive'],
    trash: ['Trash', 'Deleted Items', 'INBOX.Trash'],
  },
}

function detectProvider() {
  const explicit = String(env.mailbox.provider || '').toLowerCase()
  if (explicit === 'gmail' || explicit === 'microsoft' || explicit === 'imap') {
    return explicit
  }
  const host = String(env.mailbox.imap.host || env.smtp.host || '').toLowerCase()
  if (host.includes('gmail') || host.includes('google')) return 'gmail'
  if (
    host.includes('outlook') ||
    host.includes('office365') ||
    host.includes('microsoft')
  ) {
    return 'microsoft'
  }
  return 'imap'
}

export function getMailboxMeta() {
  const provider = detectProvider()
  const address = env.mailbox.address || env.smtp.user || ''
  const owner = env.mailbox.owner || 'HR'
  const configured = Boolean(
    env.mailbox.imap.host &&
      env.mailbox.imap.user &&
      env.mailbox.imap.pass,
  )
  return {
    configured,
    provider,
    address,
    owner,
    host: env.mailbox.imap.host || '',
    lastSyncedAt: null,
  }
}

function createImapClient() {
  const meta = getMailboxMeta()
  if (!meta.configured) {
    throw new Error(
      'Mailbox is not connected. Set IMAP (or SMTP) credentials for hr@bladefintechnologies.com.',
    )
  }
  return new ImapFlow({
    host: env.mailbox.imap.host,
    port: env.mailbox.imap.port,
    secure: env.mailbox.imap.secure,
    auth: {
      user: env.mailbox.imap.user,
      pass: env.mailbox.imap.pass,
    },
    logger: false,
  })
}

async function listMailboxPaths(client) {
  const boxes = await client.list()
  return boxes.map((box) => box.path)
}

function resolveFolderPath(folder, availablePaths, provider) {
  const aliases = FOLDER_ALIASES[provider] || FOLDER_ALIASES.imap
  const candidates = aliases[folder] || []
  const lower = availablePaths.map((p) => ({ raw: p, key: p.toLowerCase() }))
  for (const name of candidates) {
    const hit = lower.find((item) => item.key === name.toLowerCase())
    if (hit) return hit.raw
  }
  // Partial match fallback (e.g. localized labels)
  for (const name of candidates) {
    const token = name.replace(/^\[Gmail\]\//i, '').toLowerCase()
    const hit = lower.find((item) => item.key.includes(token))
    if (hit) return hit.raw
  }
  return null
}

function pickAddress(list) {
  if (!Array.isArray(list) || !list.length) return { name: '', address: '' }
  const first = list[0]
  return {
    name: String(first.name || '').trim(),
    address: String(first.address || '').trim().toLowerCase(),
  }
}

function mapAddresses(list) {
  if (!Array.isArray(list)) return []
  return list.map((item) => ({
    name: String(item.name || '').trim(),
    address: String(item.address || '').trim().toLowerCase(),
  }))
}

function directionForFolder(folder) {
  if (folder === 'sent') return 'outbound'
  if (folder === 'drafts') return 'draft'
  return 'inbound'
}

function snippetFrom(text = '', html = '') {
  const raw = String(text || '')
    .replace(/\s+/g, ' ')
    .trim()
  if (raw) return raw.slice(0, 180)
  const stripped = String(html || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return stripped.slice(0, 180)
}

async function upsertParsedMessage({
  folder,
  mailboxPath,
  uid,
  flags,
  parsed,
  meta,
}) {
  const from = pickAddress(parsed.from?.value)
  const to = mapAddresses(parsed.to?.value)
  const cc = mapAddresses(parsed.cc?.value)
  const subject = String(parsed.subject || '(no subject)').trim()
  const text = String(parsed.text || '')
  const html = String(parsed.html || '')
  const date = parsed.date ? new Date(parsed.date) : new Date()
  const messageId = String(parsed.messageId || `${folder}:${uid}`).trim()
  const seen = Array.isArray(flags)
    ? flags.some((f) => String(f).toLowerCase() === '\\seen')
    : false

  return MailboxMessage.findOneAndUpdate(
    { folder, uid },
    {
      $set: {
        messageId,
        folder,
        mailboxPath,
        mailbox: meta.address,
        mailboxOwner: meta.owner,
        provider: meta.provider,
        direction: directionForFolder(folder),
        from,
        to,
        cc,
        subject,
        snippet: snippetFrom(text, html),
        text,
        html,
        date,
        flags: Array.isArray(flags) ? flags.map(String) : [],
        seen,
      },
    },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
  )
}

/**
 * Sync one logical folder from IMAP into MongoDB.
 */
async function syncFolder(client, folder, availablePaths, meta, limit = 50) {
  const path = resolveFolderPath(folder, availablePaths, meta.provider)
  if (!path) {
    return { folder, path: null, synced: 0, skipped: true }
  }

  const lock = await client.getMailboxLock(path)
  let synced = 0
  try {
    const exists = client.mailbox?.exists || 0
    if (!exists) return { folder, path, synced: 0 }

    const start = Math.max(1, exists - limit + 1)
    const range = `${start}:${exists}`

    for await (const msg of client.fetch(range, {
      uid: true,
      flags: true,
      source: true,
      envelope: true,
    })) {
      try {
        const parsed = await simpleParser(msg.source)
        await upsertParsedMessage({
          folder,
          mailboxPath: path,
          uid: msg.uid,
          flags: [...(msg.flags || [])],
          parsed,
          meta,
        })
        synced += 1
      } catch (err) {
        console.error(`[mailbox] parse failed ${folder}/${msg.uid}:`, err.message)
      }
    }
  } finally {
    lock.release()
  }

  return { folder, path, synced }
}

/**
 * Pull recent messages for all folders into MongoDB.
 */
export async function syncMailbox({ limit = 50 } = {}) {
  const meta = getMailboxMeta()
  if (!meta.configured) {
    return {
      ok: false,
      connected: false,
      message:
        'No mailbox connected. Ask the platform administrator to connect Microsoft 365 or Gmail.',
      meta,
      results: [],
    }
  }

  const client = createImapClient()
  await client.connect()
  try {
    const availablePaths = await listMailboxPaths(client)
    const folders = ['inbox', 'sent', 'drafts', 'archive', 'trash']
    const results = []
    for (const folder of folders) {
      // eslint-disable-next-line no-await-in-loop
      results.push(await syncFolder(client, folder, availablePaths, meta, limit))
    }
    const lastSyncedAt = new Date()
    return {
      ok: true,
      connected: true,
      message: 'Mailbox synced.',
      meta: { ...meta, lastSyncedAt },
      results,
      lastSyncedAt,
    }
  } finally {
    try {
      await client.logout()
    } catch {
      // ignore logout errors
    }
  }
}

export async function testMailboxConnection() {
  const meta = getMailboxMeta()
  if (!meta.configured) {
    return {
      ok: false,
      connected: false,
      message:
        'No mailbox connected. Ask the platform administrator to connect Microsoft 365 or Gmail.',
      meta,
    }
  }
  const client = createImapClient()
  try {
    await client.connect()
    await client.logout()
    return {
      ok: true,
      connected: true,
      message: `Connected to ${meta.provider} mailbox ${meta.address}.`,
      meta,
    }
  } catch (err) {
    return {
      ok: false,
      connected: false,
      message: err.message || 'Could not connect to mailbox.',
      meta,
    }
  }
}

export async function composeAndSend({
  to,
  subject,
  text,
  html,
  saveDraft = false,
}) {
  const meta = getMailboxMeta()
  if (!meta.configured && !isMailConfigured()) {
    throw new Error('Mailbox is not connected.')
  }

  if (saveDraft) {
    const draft = await MailboxMessage.create({
      uid: Date.now(),
      messageId: `draft-${Date.now()}`,
      folder: 'drafts',
      mailboxPath: 'Drafts',
      mailbox: meta.address,
      mailboxOwner: meta.owner,
      provider: meta.provider,
      direction: 'draft',
      from: { name: meta.owner, address: meta.address },
      to: [{ name: '', address: String(to || '').trim().toLowerCase() }],
      subject: String(subject || '(no subject)').trim(),
      snippet: snippetFrom(text, html),
      text: String(text || ''),
      html: String(html || ''),
      date: new Date(),
      seen: true,
    })
    return { draft: true, message: draft }
  }

  const info = await sendMail({
    to,
    subject,
    text,
    html,
  })

  const sent = await MailboxMessage.create({
    uid: Date.now(),
    messageId: String(info.messageId || `sent-${Date.now()}`),
    folder: 'sent',
    mailboxPath: 'Sent',
    mailbox: meta.address,
    mailboxOwner: meta.owner,
    provider: meta.provider === 'imap' ? 'smtp' : meta.provider,
    direction: 'outbound',
    from: { name: meta.owner, address: meta.address },
    to: String(to || '')
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
      .map((address) => ({ name: '', address: address.toLowerCase() })),
    subject: String(subject || '(no subject)').trim(),
    snippet: snippetFrom(text, html),
    text: String(text || ''),
    html: String(html || ''),
    date: new Date(),
    seen: true,
  })

  return { draft: false, message: sent, info }
}

export async function moveMessage(doc, targetFolder) {
  if (!doc) throw new Error('Message not found')
  const allowed = ['inbox', 'sent', 'drafts', 'archive', 'trash']
  if (!allowed.includes(targetFolder)) {
    throw new Error('Invalid folder')
  }

  // Soft move in CMS store (keeps UI responsive without IMAP MOVE complexity)
  doc.folder = targetFolder
  doc.direction = directionForFolder(targetFolder)
  await doc.save()
  return doc
}
