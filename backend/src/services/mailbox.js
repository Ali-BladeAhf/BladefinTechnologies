import { ImapFlow } from 'imapflow'
import { simpleParser } from 'mailparser'
import env from '../config/env.js'
import MailboxMessage from '../models/MailboxMessage.js'
import Application from '../models/Application.js'
import {
  isMailConfigured,
  sendMail,
  stripNotificationCmsLinks,
  upgradeLegacyNotificationEmail,
} from './mailer.js'
import { mimeFromName, readStoredFile, saveBuffer } from './objectStore.js'

function safeFilePart(value) {
  return String(value || 'file')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 80)
}

/**
 * Persist mailparser / nodemailer attachment buffers.
 * Local disk in development; GridFS on Vercel so files survive serverless restarts.
 */
async function persistParsedAttachments(messageKey, parsedAttachments = []) {
  if (!Array.isArray(parsedAttachments) || !parsedAttachments.length) return []

  const saved = []
  for (const item of parsedAttachments) {
    const content = item.content
    if (!content || (!Buffer.isBuffer(content) && typeof content !== 'string')) continue
    const buffer = Buffer.isBuffer(content) ? content : Buffer.from(content)
    if (!buffer.length) continue

    const filename =
      safeFilePart(item.filename || item.cid || `attachment-${saved.length + 1}`) ||
      `attachment-${saved.length + 1}`
    const stored = await saveBuffer({
      folder: `mailbox-${safeFilePart(messageKey)}`.slice(0, 60),
      originalName: filename,
      buffer,
      mimeType: mimeFromName(
        item.filename || filename,
        item.contentType || 'application/octet-stream',
      ),
    })
    saved.push({
      filename: item.filename || filename,
      contentType: mimeFromName(
        item.filename || filename,
        item.contentType || 'application/octet-stream',
      ),
      size: buffer.length,
      url: stored.url,
      source: 'imap',
    })
  }
  return saved
}

/**
 * For careers notification emails, attach the CV stored with the Application record
 * when IMAP sync did not keep the binary (common for older rows).
 */
async function resolveCareersCvAttachment(doc) {
  const blob = `${doc.subject || ''}\n${doc.text || ''}\n${doc.html || ''}`.toLowerCase()
  if (!blob.includes('career') && !blob.includes('application') && !blob.includes('job application')) {
    return null
  }

  const emailMatch =
    String(doc.text || '').match(/Email:\s*([^\s\n]+@[^\s\n]+)/i) ||
    String(doc.html || '').match(/>\s*([a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})\s*</i)
  const email = String(emailMatch?.[1] || '')
    .trim()
    .toLowerCase()
  if (!email) return null

  const application = await Application.findOne({ email })
    .sort({ createdAt: -1 })
    .lean()
  if (!application?.cv?.url) return null
  if (!(await readStoredFile(application.cv.url))) return null

  return {
    filename: application.cv.originalName || application.cv.filename || 'CV',
    contentType: application.cv.mimeType || 'application/octet-stream',
    size: application.cv.size || 0,
    url: application.cv.url,
    source: 'application',
  }
}

async function attachmentsAreReadable(attachments = []) {
  if (!Array.isArray(attachments) || !attachments.length) return false
  for (const item of attachments) {
    if (!item?.url) return false
    // eslint-disable-next-line no-await-in-loop
    if (!(await readStoredFile(item.url))) return false
  }
  return true
}

async function persistAttachmentsOnDoc(doc, attachments) {
  doc.attachments = attachments
  if (typeof doc.save === 'function') {
    await doc.save()
  } else if (doc._id) {
    await MailboxMessage.updateOne(
      { _id: doc._id },
      { $set: { attachments } },
    )
  }
}

async function rehydrateAttachmentsFromImap(doc) {
  if (!doc?.uid || isCmsOnlyMessage(doc)) return []
  if (!getMailboxMeta().configured) return []

  try {
    return await withTimeout(
      withImap(async (client) => {
        const mailboxPath = String(doc.mailboxPath || '').trim() || 'INBOX'
        const lock = await client.getMailboxLock(mailboxPath)
        try {
          const msg = await client.fetchOne(
            String(doc.uid),
            { source: true, uid: true },
            { uid: true },
          )
          if (!msg?.source) return []
          const parsed = await simpleParser(msg.source)
          return persistParsedAttachments(
            doc.messageId || `${doc.folder}-${doc.uid}`,
            parsed.attachments,
          )
        } finally {
          lock.release()
        }
      }),
      25_000,
      'Attachment repair',
    )
  } catch (err) {
    console.error('[mailbox] attachment repair failed:', err?.message || err)
    return []
  }
}

export async function ensureMessageAttachments(doc) {
  if (!doc) return []
  let attachments = Array.isArray(doc.attachments) ? [...doc.attachments] : []
  if (await attachmentsAreReadable(attachments)) return attachments

  const repaired = await rehydrateAttachmentsFromImap(doc)
  if (await attachmentsAreReadable(repaired)) {
    await persistAttachmentsOnDoc(doc, repaired)
    return repaired
  }

  const careersCv = await resolveCareersCvAttachment(doc)
  if (careersCv) {
    attachments = [careersCv]
    await persistAttachmentsOnDoc(doc, attachments)
    return attachments
  }

  return attachments
}

export async function stripStoredNotificationLinks(doc) {
  if (!doc) return doc
  const stripped = stripNotificationCmsLinks({
    html: doc.html,
    text: doc.text,
  })
  if (!stripped) return doc
  doc.html = stripped.html
  doc.text = stripped.text
  doc.snippet = String(stripped.text || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 180)
  if (typeof doc.save === 'function') await doc.save()
  return doc
}

const FOLDER_ALIASES = {
  gmail: {
    inbox: ['INBOX'],
    sent: ['[Gmail]/Sent Mail', '[Google Mail]/Sent Mail', 'Sent', 'INBOX.Sent'],
    drafts: ['[Gmail]/Drafts', '[Google Mail]/Drafts', 'Drafts', 'INBOX.Drafts'],
    archive: ['[Gmail]/All Mail', '[Google Mail]/All Mail', 'Archive'],
    trash: ['[Gmail]/Trash', '[Google Mail]/Trash', 'Trash', 'INBOX.Trash'],
    spam: ['[Gmail]/Spam', '[Google Mail]/Spam', 'Spam', 'Junk'],
  },
  microsoft: {
    inbox: ['INBOX', 'Inbox'],
    sent: ['Sent Items', 'Sent', 'INBOX.Sent'],
    drafts: ['Drafts', 'INBOX.Drafts'],
    archive: ['Archive', 'INBOX.Archive'],
    trash: ['Deleted Items', 'Trash', 'INBOX.Trash'],
    spam: ['Junk Email', 'Junk', 'Spam', 'INBOX.Junk'],
  },
  imap: {
    inbox: ['INBOX'],
    sent: ['Sent', 'Sent Items', 'INBOX.Sent'],
    drafts: ['Drafts', 'INBOX.Drafts'],
    archive: ['Archive', 'INBOX.Archive'],
    trash: ['Trash', 'Deleted Items', 'INBOX.Trash'],
    spam: ['Spam', 'Junk', 'INBOX.Spam', 'INBOX.Junk'],
  },
}

const LOGICAL_FOLDERS = ['inbox', 'sent', 'drafts', 'archive', 'trash', 'spam']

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
  const missing = []
  if (!env.mailbox.imap.host) missing.push('IMAP_HOST')
  if (!env.mailbox.imap.user) missing.push('IMAP_USER (or SMTP_USER)')
  if (!env.mailbox.imap.pass) missing.push('IMAP_PASS (or SMTP_PASS)')
  const configured = missing.length === 0
  return {
    configured,
    provider,
    address,
    owner,
    host: env.mailbox.imap.host || '',
    missing,
    lastSyncedAt: null,
  }
}

function mailboxNotConfiguredMessage(meta = getMailboxMeta()) {
  const missing = Array.isArray(meta.missing) && meta.missing.length
    ? meta.missing.join(', ')
    : 'IMAP_HOST, IMAP_USER, IMAP_PASS'
  return `No mailbox connected. Set ${missing} on the API host, then redeploy or Sync.`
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
    // Keep IMAP sockets from hanging the CMS sync forever
    socketTimeout: 60_000,
    greetingTimeout: 20_000,
    connectionTimeout: 20_000,
  })
}

/** Prevent overlapping IMAP syncs from piling up and timing out clients. */
let syncInFlight = null

async function withImap(fn) {
  const client = createImapClient()
  await client.connect()
  try {
    return await fn(client)
  } finally {
    try {
      await client.logout()
    } catch {
      // ignore logout errors
    }
  }
}

function withTimeout(promise, ms, label = 'IMAP') {
  let timer
  return Promise.race([
    promise.finally(() => {
      if (timer) clearTimeout(timer)
    }),
    new Promise((_, reject) => {
      timer = setTimeout(
        () => reject(new Error(`${label} timed out after ${ms}ms`)),
        ms,
      )
    }),
  ])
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

function isCmsOnlyMessage(doc) {
  if (!doc?.uid) return true
  const messageId = String(doc.messageId || '')
  if (messageId.startsWith('draft-') || messageId.startsWith('sent-')) return true
  if (doc.provider === 'smtp') return true
  // Local compose rows use placeholder paths until a real IMAP sync upserts them
  const path = String(doc.mailboxPath || '')
  if (!path || path === 'Sent' || path === 'Drafts') return true
  return false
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
  let text = String(parsed.text || '')
  let html = String(parsed.html || '')
  const upgraded = upgradeLegacyNotificationEmail({ html, text, subject })
  if (upgraded) {
    html = upgraded.html
    text = upgraded.text
  }
  const date = parsed.date ? new Date(parsed.date) : new Date()
  const messageId = String(parsed.messageId || `${folder}:${uid}`).trim()
  const inReplyTo = String(parsed.inReplyTo || '').trim()
  const references = Array.isArray(parsed.references)
    ? parsed.references.map(String)
    : parsed.references
      ? [String(parsed.references)]
      : []
  const seen = Array.isArray(flags)
    ? flags.some((f) => String(f).toLowerCase() === '\\seen')
    : false

  const attachments = await persistParsedAttachments(
    messageId || `${folder}-${uid}`,
    parsed.attachments,
  )

  // Keep CMS archive/trash assignments — Gmail All Mail / label quirks must not
  // resurrect a message back into Inbox on the next sync.
  if (messageId && (folder === 'inbox' || folder === 'sent' || folder === 'drafts')) {
    const held = await MailboxMessage.findOne({
      messageId,
      folder: { $in: ['archive', 'trash'] },
    })
    if (held) return held
  }

  const $set = {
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
    inReplyTo,
    references,
  }
  if (attachments.length) {
    $set.attachments = attachments
  }

  return MailboxMessage.findOneAndUpdate(
    { folder, uid },
    { $set },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
  )
}

/**
 * Sync one logical folder from IMAP into MongoDB.
 */
async function syncFolder(client, folder, availablePaths, meta, limit = 50) {
  // Gmail has no real Archive mailbox — "[Gmail]/All Mail" is every message.
  // CMS archive is maintained by moveMessage (remove Inbox label / local folder).
  if (folder === 'archive' && meta.provider === 'gmail') {
    return { folder, path: null, synced: 0, skipped: true }
  }

  const path = resolveFolderPath(folder, availablePaths, meta.provider)
  if (!path) {
    return { folder, path: null, synced: 0, skipped: true }
  }

  const lock = await client.getMailboxLock(path)
  let synced = 0
  let updated = 0
  const messages = []
  try {
    const exists = client.mailbox?.exists || 0
    if (!exists) return { folder, path, synced: 0, updated: 0, messages }

    const start = Math.max(1, exists - limit + 1)
    const range = `${start}:${exists}`

    // Pass 1 — light metadata only (fast). Collect UIDs we still need bodies for.
    const existing = await MailboxMessage.find({ folder })
      .select('uid seen flags text html attachments subject mailboxPath messageId folder')
      .lean()
    const byUid = new Map(existing.map((row) => [row.uid, row]))
    const needBody = []

    for await (const msg of client.fetch(range, {
      uid: true,
      flags: true,
      envelope: true,
    })) {
      const flags = [...(msg.flags || [])]
      const seen = flags.some((f) => String(f).toLowerCase() === '\\seen')
      const prev = byUid.get(msg.uid)

      if (prev && (prev.text || prev.html)) {
        // Already stored — only refresh flags/seen
        if (prev.seen !== seen) {
          await MailboxMessage.updateOne(
            { folder, uid: msg.uid },
            { $set: { seen, flags: flags.map(String), mailboxPath: path } },
          )
          updated += 1
        }
        const storedAttachments = Array.isArray(prev.attachments) ? prev.attachments : []
        const filesOk = storedAttachments.length
          ? await attachmentsAreReadable(storedAttachments)
          : false
        const looksLikeCareers = /career|application/i.test(String(prev.subject || ''))
        if (filesOk || (!storedAttachments.length && !looksLikeCareers)) continue
      }
      needBody.push(msg.uid)
    }

    // Pass 2 — download MIME only for new / incomplete rows
    if (needBody.length) {
      for await (const msg of client.fetch(
        needBody.join(','),
        {
          uid: true,
          flags: true,
          source: true,
          envelope: true,
        },
        { uid: true },
      )) {
        try {
          const isBrandNew = !byUid.has(msg.uid)
          const parsed = await simpleParser(msg.source)
          const doc = await upsertParsedMessage({
            folder,
            mailboxPath: path,
            uid: msg.uid,
            flags: [...(msg.flags || [])],
            parsed,
            meta,
          })
          synced += 1
          if (isBrandNew && doc) {
            messages.push({
              id: String(doc._id),
              folder,
              subject: doc.subject || '(no subject)',
              snippet: doc.snippet || '',
              from: doc.from || null,
              date: doc.date || null,
              direction: doc.direction || directionForFolder(folder),
            })
          }
        } catch (err) {
          console.error(
            `[mailbox] parse failed ${folder}/${msg.uid}:`,
            err.message,
          )
        }
      }
    }
  } finally {
    lock.release()
  }

  return { folder, path, synced, updated, messages }
}

/**
 * Pull recent messages for all folders into MongoDB.
 */
function friendlyImapError(err) {
  const raw = String(err?.message || err || '').trim()
  const lower = raw.toLowerCase()
  const responseText = String(err?.responseText || err?.response || '').trim()
  const responseLower = responseText.toLowerCase()
  const serverCode = String(err?.serverResponseCode || '').trim().toLowerCase()
  const combined = `${lower} ${responseLower} ${serverCode}`

  // ImapFlow often surfaces Gmail auth failures as message "Command failed"
  // while authenticationFailed / AUTHENTICATIONFAILED carry the real cause.
  if (
    err?.authenticationFailed ||
    combined.includes('authenticationfailed') ||
    combined.includes('authentication failed') ||
    combined.includes('invalid credentials') ||
    combined.includes('invalid login') ||
    combined.includes('username and password not accepted') ||
    combined.includes('application-specific password')
  ) {
    return 'Mailbox authentication failed. Verify IMAP_USER and IMAP_PASS (app password for Gmail).'
  }
  if (!raw || lower === 'command failed') {
    return 'Could not reach the mailbox provider. Check IMAP credentials or try Sync again shortly.'
  }
  if (lower.includes('authentication') || lower.includes('invalid credentials')) {
    return 'Mailbox authentication failed. Verify IMAP_USER and IMAP_PASS (app password for Gmail).'
  }
  if (lower.includes('timeout') || lower.includes('timed out')) {
    return 'Mailbox connection timed out. Please try Sync again.'
  }
  if (lower.includes('enotfound') || lower.includes('econnrefused')) {
    return 'Could not reach the IMAP host. Check IMAP_HOST and network access.'
  }
  return raw
}

export async function syncMailbox({ limit = 40, folders } = {}) {
  const meta = getMailboxMeta()
  if (!meta.configured) {
    return {
      ok: false,
      connected: false,
      message: mailboxNotConfiguredMessage(meta),
      meta,
      results: [],
    }
  }

  // Coalesce concurrent sync requests onto one in-flight job
  if (syncInFlight) {
    try {
      return await syncInFlight
    } catch {
      // fall through and start a fresh sync
    }
  }

  const folderList = Array.isArray(folders) && folders.length
    ? folders.filter((f) => LOGICAL_FOLDERS.includes(f))
    : LOGICAL_FOLDERS

  const job = (async () => {
    try {
      return await withImap(async (client) => {
        const availablePaths = await listMailboxPaths(client)
        const results = []
        for (const folder of folderList) {
          // eslint-disable-next-line no-await-in-loop
          results.push(
            await syncFolder(client, folder, availablePaths, meta, limit),
          )
        }
        const lastSyncedAt = new Date()
        const syncedCount = results.reduce(
          (sum, row) => sum + (row.synced || 0),
          0,
        )
        const updatedCount = results.reduce(
          (sum, row) => sum + (row.updated || 0),
          0,
        )
        const parts = []
        if (syncedCount) {
          parts.push(
            `${syncedCount} new message${syncedCount === 1 ? '' : 's'}`,
          )
        }
        if (updatedCount) {
          parts.push(
            `${updatedCount} updated`,
          )
        }
        const detail = parts.length ? parts.join(', ') : 'no changes'
        const newMessages = results.flatMap((row) => row.messages || [])
        return {
          ok: true,
          connected: true,
          message: `Mailbox sync complete (${detail}) from ${meta.address}.`,
          meta: { ...meta, lastSyncedAt },
          results,
          newMessages,
          lastSyncedAt,
          syncedCount,
          updatedCount,
        }
      })
    } catch (err) {
      console.error(
        '[mailbox] sync failed:',
        err?.serverResponseCode || '',
        err?.responseText || err?.message || err,
      )
      return {
        ok: false,
        connected: true,
        message: friendlyImapError(err),
        meta,
        results: [],
      }
    } finally {
      syncInFlight = null
    }
  })()

  syncInFlight = job
  return job
}

/**
 * Status for CMS: trust configured credentials so a busy/failed IMAP probe
 * does not flip the whole inbox UI to "offline / Command failed".
 */
export async function getMailboxConnectionStatus({ liveProbe = false } = {}) {
  const meta = getMailboxMeta()
  if (!meta.configured) {
    return {
      ok: false,
      connected: false,
      message: mailboxNotConfiguredMessage(meta),
      meta,
    }
  }

  if (!liveProbe) {
    return {
      ok: true,
      connected: true,
      message: `Connected to ${meta.provider} mailbox ${meta.address}.`,
      meta,
    }
  }

  try {
    await withImap(async () => true)
    return {
      ok: true,
      connected: true,
      message: `Connected to ${meta.provider} mailbox ${meta.address}.`,
      meta,
    }
  } catch (err) {
    console.error(
      '[mailbox] live probe failed:',
      err?.serverResponseCode || '',
      err?.responseText || err?.message || err,
    )
    return {
      ok: false,
      connected: true,
      liveOk: false,
      message: friendlyImapError(err),
      meta,
    }
  }
}

export async function testMailboxConnection() {
  return getMailboxConnectionStatus({ liveProbe: true })
}

function buildReplySubject(subject) {
  const clean = String(subject || '(no subject)').trim()
  if (/^re:/i.test(clean)) return clean
  return `Re: ${clean}`
}

function buildQuotedBody(original) {
  const when = original.date
    ? new Date(original.date).toUTCString()
    : 'earlier'
  const who =
    original.from?.address ||
    original.from?.name ||
    'the sender'
  const body = String(original.text || '')
    .trim()
    .split('\n')
    .map((line) => `> ${line}`)
    .join('\n')
  return `\n\n\nOn ${when}, ${who} wrote:\n${body || '> (no content)'}`
}

function parseAddressList(value) {
  return String(value || '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((address) => ({ name: '', address: address.toLowerCase() }))
}

function normalizeAttachments(list = []) {
  if (!Array.isArray(list)) return []
  return list
    .map((item) => {
      if (!item) return null
      const filename = String(item.filename || item.name || 'attachment').trim()
      const contentType = String(
        item.contentType || item.type || 'application/octet-stream',
      ).trim()
      if (item.contentBase64 || item.content) {
        return {
          filename,
          contentType,
          content: Buffer.from(
            String(item.contentBase64 || item.content),
            'base64',
          ),
        }
      }
      return null
    })
    .filter(Boolean)
}

export async function composeAndSend({
  to,
  cc = '',
  subject,
  text,
  html,
  saveDraft = false,
  inReplyTo = '',
  references = [],
  replyToMessageId = '',
  attachments = [],
}) {
  const meta = getMailboxMeta()
  if (!meta.configured && !isMailConfigured()) {
    throw new Error('Mailbox is not connected.')
  }

  const replyHeaders = {}
  const replyMessageId = String(inReplyTo || replyToMessageId || '').trim()
  if (replyMessageId) {
    replyHeaders.inReplyTo = replyMessageId
    const refs = Array.isArray(references)
      ? references.map(String).filter(Boolean)
      : []
    if (!refs.includes(replyMessageId)) refs.push(replyMessageId)
    replyHeaders.references = refs.join(' ')
  }

  const toList = parseAddressList(to)
  const ccList = parseAddressList(cc)
  const mailAttachments = normalizeAttachments(attachments)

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
      to: toList,
      cc: ccList,
      subject: String(subject || '(no subject)').trim(),
      snippet: snippetFrom(text, html),
      text: String(text || ''),
      html: String(html || ''),
      date: new Date(),
      seen: true,
      inReplyTo: replyMessageId,
      references: replyHeaders.references
        ? replyHeaders.references.split(/\s+/).filter(Boolean)
        : [],
    })
    return { draft: true, message: draft }
  }

  const info = await sendMail({
    to: toList.map((a) => a.address).join(', '),
    cc: ccList.length ? ccList.map((a) => a.address).join(', ') : undefined,
    subject,
    text,
    html,
    attachments: mailAttachments.length ? mailAttachments : undefined,
    headers: replyHeaders,
    inReplyTo: replyHeaders.inReplyTo,
    references: replyHeaders.references,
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
    to: toList,
    cc: ccList,
    subject: String(subject || '(no subject)').trim(),
    snippet: snippetFrom(text, html),
    text: String(text || ''),
    html: String(html || ''),
    date: new Date(),
    seen: true,
    inReplyTo: replyMessageId,
    references: replyHeaders.references
      ? replyHeaders.references.split(/\s+/).filter(Boolean)
      : [],
  })

  // Pull Sent folder so the provider copy shows up after SMTP send
  try {
    await syncMailbox({ limit: 20 })
  } catch (err) {
    console.error('[mailbox] post-send sync failed:', err.message)
  }

  return { draft: false, message: sent, info }
}

export function buildReplyDraft(doc, { replyAll = false } = {}) {
  if (!doc) throw new Error('Message not found')
  const meta = getMailboxMeta()
  const self = String(meta.address || '').toLowerCase()
  const fromAddress = String(doc.from?.address || '').toLowerCase()
  const isOutbound =
    doc.direction === 'outbound' ||
    doc.folder === 'sent' ||
    (fromAddress && fromAddress === self)

  let to = ''
  if (isOutbound) {
    const recipients = (doc.to || [])
      .map((a) => String(a.address || '').toLowerCase())
      .filter((a) => a && a !== self)
    if (replyAll) {
      recipients.push(
        ...(doc.cc || [])
          .map((a) => String(a.address || '').toLowerCase())
          .filter((a) => a && a !== self),
      )
    }
    to = [...new Set(recipients)].join(', ')
  } else {
    to = fromAddress
    if (replyAll) {
      const recipients = [
        fromAddress,
        ...(doc.to || []).map((a) => a.address),
        ...(doc.cc || []).map((a) => a.address),
      ]
        .map((a) => String(a || '').toLowerCase())
        .filter((a) => a && a !== self)
      to = [...new Set(recipients)].join(', ')
    }
  }

  const refs = [
    ...(Array.isArray(doc.references) ? doc.references : []),
    doc.messageId,
  ]
    .map(String)
    .filter(Boolean)

  return {
    to,
    subject: buildReplySubject(doc.subject),
    text: buildQuotedBody(doc),
    inReplyTo: doc.messageId || '',
    references: [...new Set(refs)],
    replyToId: String(doc._id),
  }
}

/**
 * Persist folder change in Mongo so CMS tabs/counts update even when IMAP is slow.
 */
async function applyLocalFolderMove(doc, targetFolder, extras = {}) {
  if (extras.uid != null) doc.uid = Number(extras.uid) || doc.uid
  if (extras.mailboxPath != null) doc.mailboxPath = extras.mailboxPath

  const clash = await MailboxMessage.findOne({
    folder: targetFolder,
    uid: doc.uid,
    _id: { $ne: doc._id },
  })
  if (clash) {
    // Prefer the moved row's content; drop the stale synced duplicate.
    await clash.deleteOne()
  }

  // Drop other folder copies of the same RFC message id (inbox + archive dupes).
  const messageId = String(doc.messageId || '').trim()
  if (messageId && !messageId.startsWith('draft-') && !messageId.startsWith('sent-')) {
    await MailboxMessage.deleteMany({
      messageId,
      _id: { $ne: doc._id },
      folder: { $ne: targetFolder },
    })
  }

  doc.folder = targetFolder
  doc.direction = directionForFolder(targetFolder)
  await doc.save()
  return doc
}

/**
 * Gmail "Archive" = move out of INBOX into All Mail (removes the Inbox label).
 */
async function imapMoveToFolder(client, doc, targetFolder, meta, availablePaths) {
  const sourcePath =
    doc.mailboxPath ||
    resolveFolderPath(doc.folder, availablePaths, meta.provider)
  const destPath = resolveFolderPath(targetFolder, availablePaths, meta.provider)

  if (!sourcePath) {
    throw new Error(`Could not resolve source folder for ${doc.folder}`)
  }
  if (!destPath) {
    throw new Error(`Could not resolve destination folder for ${targetFolder}`)
  }
  if (sourcePath === destPath) {
    return { uid: doc.uid, mailboxPath: sourcePath }
  }

  const lock = await client.getMailboxLock(sourcePath)
  try {
    const result = await client.messageMove(String(doc.uid), destPath, {
      uid: true,
    })
    const uidMap = result?.uidMap
    let newUid = doc.uid
    if (uidMap && typeof uidMap.get === 'function') {
      newUid = uidMap.get(doc.uid) || uidMap.get(Number(doc.uid)) || doc.uid
    }
    return {
      uid: Number(newUid) || doc.uid,
      mailboxPath: destPath,
    }
  } finally {
    lock.release()
  }
}

/**
 * Move a message on the provider (Gmail / Microsoft / IMAP) and update Mongo.
 * Local CMS folder is updated first so Archive/Trash tabs and counters always refresh.
 */
export async function moveMessage(doc, targetFolder) {
  if (!doc) throw new Error('Message not found')
  const allowed = LOGICAL_FOLDERS
  if (!allowed.includes(targetFolder)) {
    throw new Error('Invalid folder')
  }
  if (doc.folder === targetFolder) return doc

  const meta = getMailboxMeta()
  const sourceSnapshot = {
    uid: doc.uid,
    mailboxPath: doc.mailboxPath,
    folder: doc.folder,
    messageId: doc.messageId,
  }
  const wasCmsOnly = isCmsOnlyMessage(doc)

  // Always update CMS first — Archive/Trash counters must not depend on IMAP.
  const updated = await applyLocalFolderMove(doc, targetFolder)

  if (wasCmsOnly || !meta.configured) {
    return updated
  }

  try {
    const imapExtras = await withTimeout(
      withImap(async (client) => {
        const availablePaths = await listMailboxPaths(client)
        return imapMoveToFolder(
          client,
          sourceSnapshot,
          targetFolder,
          meta,
          availablePaths,
        )
      }),
      12000,
      'Mailbox move',
    )
    if (imapExtras?.uid != null || imapExtras?.mailboxPath) {
      if (imapExtras.uid != null) {
        updated.uid = Number(imapExtras.uid) || updated.uid
      }
      if (imapExtras.mailboxPath) updated.mailboxPath = imapExtras.mailboxPath
      await updated.save()
    }
  } catch (err) {
    console.error(
      `[mailbox] IMAP move to ${targetFolder} failed:`,
      err?.message || err,
    )
  }

  return updated
}

/**
 * Permanently delete on the provider (and from Mongo).
 */
export async function permanentlyDeleteMessage(doc) {
  if (!doc) throw new Error('Message not found')
  const meta = getMailboxMeta()

  if (!isCmsOnlyMessage(doc) && meta.configured) {
    await withImap(async (client) => {
      const availablePaths = await listMailboxPaths(client)
      const path =
        doc.mailboxPath ||
        resolveFolderPath(doc.folder, availablePaths, meta.provider)
      if (!path) {
        throw new Error(`Could not resolve folder path for ${doc.folder}`)
      }
      const lock = await client.getMailboxLock(path)
      try {
        await client.messageDelete(String(doc.uid), { uid: true })
      } finally {
        lock.release()
      }
    })
  }

  await doc.deleteOne()
  return true
}

/**
 * Mark read/unread on provider + Mongo.
 * Local Mongo is updated first so CMS "View" stays instant.
 */
export async function setMessageSeen(doc, seen = true) {
  if (!doc) throw new Error('Message not found')
  const meta = getMailboxMeta()

  doc.seen = Boolean(seen)
  const flags = new Set((doc.flags || []).map(String))
  if (seen) flags.add('\\Seen')
  else flags.delete('\\Seen')
  doc.flags = [...flags]
  await doc.save()

  if (!isCmsOnlyMessage(doc) && meta.configured) {
    try {
      await withTimeout(
        withImap(async (client) => {
          const availablePaths = await listMailboxPaths(client)
          const path =
            doc.mailboxPath ||
            resolveFolderPath(doc.folder, availablePaths, meta.provider)
          if (!path) return
          const lock = await client.getMailboxLock(path)
          try {
            if (seen) {
              await client.messageFlagsAdd(String(doc.uid), ['\\Seen'], {
                uid: true,
              })
            } else {
              await client.messageFlagsRemove(String(doc.uid), ['\\Seen'], {
                uid: true,
              })
            }
          } finally {
            lock.release()
          }
        }),
        10000,
        'Mark seen',
      )
    } catch (err) {
      console.error('[mailbox] set seen failed:', err.message)
    }
  }

  return doc
}
