import MailboxMessage from '../models/MailboxMessage.js'
import Lead from '../models/Lead.js'
import {
  composeAndSend,
  getMailboxMeta,
  moveMessage,
  syncMailbox,
  testMailboxConnection,
} from '../services/mailbox.js'

function serializeMessage(doc) {
  if (!doc) return null
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : doc
  return {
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
    text: obj.text,
    html: obj.html,
    date: obj.date,
    seen: obj.seen,
    linkedLeadId: obj.linkedLeadId ? String(obj.linkedLeadId) : null,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  }
}

export async function getMailboxStatus(req, res, next) {
  try {
    const probe = await testMailboxConnection()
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
    const limit = Math.min(Number(req.body?.limit) || 50, 150)
    const result = await syncMailbox({ limit })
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
    const rows = await MailboxMessage.find(filter)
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
      data: rows.map(serializeMessage),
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
    if (!doc.seen) {
      doc.seen = true
      await doc.save()
    }
    res.json({ success: true, data: serializeMessage(doc) })
  } catch (err) {
    next(err)
  }
}

export async function composeMailboxMessage(req, res, next) {
  try {
    const to = String(req.body?.to || '').trim()
    const subject = String(req.body?.subject || '').trim()
    const text = String(req.body?.text || req.body?.body || '').trim()
    const html = String(req.body?.html || '').trim()
    const saveDraft = Boolean(req.body?.saveDraft)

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
    if (!text && !html) {
      return res.status(400).json({
        success: false,
        message: 'Message body is required.',
      })
    }

    const result = await composeAndSend({ to, subject, text, html, saveDraft })
    res.status(201).json({
      success: true,
      message: saveDraft ? 'Draft saved.' : 'Email sent.',
      data: serializeMessage(result.message),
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

    if (req.body?.folder) {
      await moveMessage(doc, String(req.body.folder).toLowerCase())
    }
    if (typeof req.body?.seen === 'boolean') {
      doc.seen = req.body.seen
      await doc.save()
    }
    if (req.body?.linkedLeadId !== undefined) {
      const leadId = req.body.linkedLeadId
      if (leadId) {
        const lead = await Lead.findById(leadId)
        if (!lead) {
          return res.status(400).json({
            success: false,
            message: 'Linked lead not found.',
          })
        }
        doc.linkedLeadId = lead._id
      } else {
        doc.linkedLeadId = null
      }
      await doc.save()
    }

    res.json({
      success: true,
      message: 'Message updated.',
      data: serializeMessage(doc),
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
      await moveMessage(doc, 'trash')
      return res.json({
        success: true,
        message: 'Message moved to Trash.',
        data: serializeMessage(doc),
      })
    }
    await doc.deleteOne()
    res.json({ success: true, message: 'Message permanently deleted.' })
  } catch (err) {
    next(err)
  }
}

export async function mailboxMetaProbe(_req, res) {
  res.json({ success: true, data: getMailboxMeta() })
}
