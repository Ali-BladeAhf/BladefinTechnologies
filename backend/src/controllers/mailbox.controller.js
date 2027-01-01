import MailboxMessage from '../models/MailboxMessage.js'
import Lead from '../models/Lead.js'
import {
  buildReplyDraft,
  composeAndSend,
  ensureMessageAttachments,
  getMailboxConnectionStatus,
  getMailboxMeta,
  moveMessage,
  permanentlyDeleteMessage,
  setMessageSeen,
  stripStoredNotificationLinks,
  syncMailbox,
} from '../services/mailbox.js'
import { upgradeLegacyNotificationEmail } from '../services/mailer.js'
import { buildStoredFilePreview } from '../services/filePreview.js'

function serializeMessage(doc, { includeBody = true } = {}) {
  if (!doc) return null
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : doc
  const attachments = Array.isArray(obj.attachments)
    ? obj.attachments.map((item, index) => ({
        index,
        filename: item.filename || `attachment-${index + 1}`,
        contentType: item.contentType || 'application/octet-stream',
        size: item.size || 0,
        url: item.url || '',
        source: item.source || 'imap',
      }))
    : []
  const base = {
    id: String(obj._id),
    uid: obj.uid,
    messageId: obj.messageId,
    folder: obj.folder,
    mailbox: obj.mailbox,
    mailboxOwner: obj.mailboxOwner,
    provider: obj.provider,
    direction: obj.direction,
    from: obj.from || {},
    to: obj.to || [],
    cc: obj.cc || [],
    subject: obj.subject,
    snippet: obj.snippet,
    date: obj.date,
    seen: obj.seen,
    inReplyTo: obj.inReplyTo || '',
    references: obj.references || [],
    attachments,
    linkedLeadId: obj.linkedLeadId ? String(obj.linkedLeadId) : null,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  }
  if (includeBody) {
    base.text = obj.text
    base.html = obj.html
  }
  return base
}

export async function getMailboxStatus(req, res, next) {
  try {
    const liveProbe = String(req.query.probe || '') === '1'
    const probe = await getMailboxConnectionStatus({ liveProbe })
    const latest = await MailboxMessage.findOne().sort({ updatedAt: -1 }).lean()
    const counts = await MailboxMessage.aggregate([
      { $group: { _id: '$folder', count: { $sum: 1 } } },
    ])
    const folderCounts = Object.fromEntries(
      counts.map((row) => [row._id, row.count]),
    )
    res.json({
      success: true,
      data: {
        ...probe,
        meta: {
          ...probe.meta,
          lastSyncedAt: latest?.updatedAt || null,
        },
        folderCounts,
      },
    })
  } catch (err) {
    next(err)
  }
}

export async function syncMailboxMessages(req, res, next) {
  try {
    const limit = Math.min(Number(req.body?.limit) || 40, 100)
    const folders = Array.isArray(req.body?.folders)
      ? req.body.folders.map((f) => String(f).toLowerCase())
      : undefined
    const result = await syncMailbox({ limit, folders })
    if (res.headersSent) return
    res.json({
      success: result.ok,
      message: result.message,
      data: result,
    })
  } catch (err) {
    next(err)
  }
}

export async function listMailboxMessages(req, res, next) {
  try {
    const folder = String(req.query.folder || 'inbox').toLowerCase()
    const q = String(req.query.q || '').trim()
    const page = Math.max(1, Number(req.query.page) || 1)
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10))
    const filter = { folder }

    if (q) {
      const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
      filter.$or = [
        { subject: regex },
        { 'from.address': regex },
        { 'from.name': regex },
        { snippet: regex },
      ]
    }

    const total = await MailboxMessage.countDocuments(filter)
    // List view skips html/text bodies — keeps the table fast; detail fetch loads body.
    const rows = await MailboxMessage.find(filter)
      .select('-text -html')
      .sort({ date: -1 })
      .skip((page - 1) * limit)
      .limit(limit)

    res.json({
      success: true,
      count: rows.length,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit) || 1),
      data: rows.map((row) => serializeMessage(row, { includeBody: false })),
    })
  } catch (err) {
    next(err)
  }
}

export async function getMailboxMessage(req, res, next) {
  try {
    const doc = await MailboxMessage.findById(req.params.id)
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Message not found' })
    }

    // Upgrade legacy contact/careers HTML to the current simple template
    const upgraded = upgradeLegacyNotificationEmail({
      html: doc.html,
      text: doc.text,
      subject: doc.subject,
    })
    if (upgraded) {
      doc.html = upgraded.html
      doc.text = upgraded.text
      doc.snippet = String(upgraded.text || '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 180)
      await doc.save()
    }

    await stripStoredNotificationLinks(doc)

    // Repair missing mailbox files from IMAP or the careers application CV
    await ensureMessageAttachments(doc)

    // Never block "View" on IMAP — mark read locally, sync provider in background
    if (!doc.seen) {
      doc.seen = true
      const flags = new Set((doc.flags || []).map(String))
      flags.add('\\Seen')
      doc.flags = [...flags]
      await doc.save()
      setMessageSeen(doc, true).catch((err) => {
        console.error('[mailbox] background seen sync failed:', err?.message || err)
      })
    }
    res.json({ success: true, data: serializeMessage(doc) })
  } catch (err) {
    next(err)
  }
}

export async function previewMailboxFile(req, res, next) {
  try {
    const url = String(req.query.url || '').trim()
    const filename = String(req.query.filename || '').trim()
    if (!url.startsWith('/uploads/') || url.includes('..')) {
      return res.status(400).json({
        success: false,
        message: 'A stored upload path is required.',
      })
    }

    const preview = await buildStoredFilePreview({ url, filename })
    if (!preview) {
      return res.status(404).json({
        success: false,
        message: 'File not found',
      })
    }

    res.json({ success: true, data: preview })
  } catch (err) {
    next(err)
  }
}

export async function composeMailboxMessage(req, res, next) {
  try {
    const to = String(req.body?.to || '').trim()
    const cc = String(req.body?.cc || '').trim()
    const subject = String(req.body?.subject || '').trim()
    const text = String(req.body?.text || req.body?.body || '').trim()
    const html = String(req.body?.html || '').trim()
    const saveDraft = Boolean(req.body?.saveDraft)
    const inReplyTo = String(req.body?.inReplyTo || '').trim()
    const references = Array.isArray(req.body?.references)
      ? req.body.references.map(String)
      : []
    const replyToMessageId = String(req.body?.replyToMessageId || '').trim()
    const attachments = Array.isArray(req.body?.attachments)
      ? req.body.attachments
      : []

    if (!to && !saveDraft) {
      return res.status(400).json({
        success: false,
        message: 'Recipient email is required.',
      })
    }
    if (!subject && !saveDraft) {
      return res.status(400).json({
        success: false,
        message: 'Subject is required.',
      })
    }
    if (!text && !html && !saveDraft) {
      return res.status(400).json({
        success: false,
        message: 'Message body is required.',
      })
    }

    const result = await composeAndSend({
      to,
      cc,
      subject,
      text,
      html,
      saveDraft,
      inReplyTo,
      references,
      replyToMessageId,
      attachments,
    })
    res.status(201).json({
      success: true,
      message: saveDraft ? 'Draft saved.' : 'Email sent.',
      data: serializeMessage(result.message),
    })
  } catch (err) {
    next(err)
  }
}

export async function replyMailboxMessage(req, res, next) {
  try {
    const doc = await MailboxMessage.findById(req.params.id)
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Message not found' })
    }

    const replyAll = Boolean(req.body?.replyAll)
    const draft = buildReplyDraft(doc, { replyAll })
    const text = String(req.body?.text || req.body?.body || draft.text).trim()
    const subject = String(req.body?.subject || draft.subject).trim()
    const to = String(req.body?.to || draft.to).trim()

    if (!to) {
      return res.status(400).json({
        success: false,
        message: 'Recipient email is required.',
      })
    }
    if (!text) {
      return res.status(400).json({
        success: false,
        message: 'Message body is required.',
      })
    }

    const result = await composeAndSend({
      to,
      subject,
      text,
      inReplyTo: draft.inReplyTo,
      references: draft.references,
      replyToMessageId: draft.inReplyTo,
    })

    res.status(201).json({
      success: true,
      message: 'Reply sent.',
      data: serializeMessage(result.message),
      draft,
    })
  } catch (err) {
    next(err)
  }
}

export async function getReplyDraft(req, res, next) {
  try {
    const doc = await MailboxMessage.findById(req.params.id)
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Message not found' })
    }
    const replyAll = String(req.query.replyAll || '') === '1'
    res.json({
      success: true,
      data: buildReplyDraft(doc, { replyAll }),
    })
  } catch (err) {
    next(err)
  }
}

export async function updateMailboxMessage(req, res, next) {
  try {
    const doc = await MailboxMessage.findById(req.params.id)
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Message not found' })
    }

    const nextFolder = req.body?.folder
      ? String(req.body.folder).toLowerCase()
      : null
    if (nextFolder) {
      await moveMessage(doc, nextFolder)
    }
    if (typeof req.body?.seen === 'boolean') {
      const freshForSeen = await MailboxMessage.findById(req.params.id)
      await setMessageSeen(freshForSeen || doc, req.body.seen)
    }
    if (req.body?.linkedLeadId !== undefined) {
      const freshForLink = await MailboxMessage.findById(req.params.id)
      const target = freshForLink || doc
      const leadId = req.body.linkedLeadId
      if (leadId) {
        const lead = await Lead.findById(leadId)
        if (!lead) {
          return res.status(400).json({
            success: false,
            message: 'Linked lead not found.',
          })
        }
        target.linkedLeadId = lead._id
      } else {
        target.linkedLeadId = null
      }
      await target.save()
    }

    const fresh = await MailboxMessage.findById(req.params.id)
    const folderMessages = {
      archive: 'Message archived.',
      trash: 'Message moved to Trash.',
      inbox: 'Message restored to Inbox.',
      sent: 'Message moved to Sent.',
      drafts: 'Message moved to Drafts.',
    }
    res.json({
      success: true,
      message:
        (nextFolder && folderMessages[nextFolder]) ||
        'Message updated on mailbox provider.',
      data: serializeMessage(fresh || doc),
    })
  } catch (err) {
    next(err)
  }
}

export async function deleteMailboxMessage(req, res, next) {
  try {
    const doc = await MailboxMessage.findById(req.params.id)
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Message not found' })
    }
    if (doc.folder !== 'trash') {
      const moved = await moveMessage(doc, 'trash')
      return res.json({
        success: true,
        message: 'Message moved to Trash on the mailbox provider.',
        data: serializeMessage(moved),
      })
    }
    await permanentlyDeleteMessage(doc)
    res.json({
      success: true,
      message: 'Message permanently deleted from the mailbox provider.',
    })
  } catch (err) {
    next(err)
  }
}

export async function mailboxMetaProbe(_req, res) {
  res.json({ success: true, data: getMailboxMeta() })
}
