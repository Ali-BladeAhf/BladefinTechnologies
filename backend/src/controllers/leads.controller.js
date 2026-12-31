import Lead from '../models/Lead.js'
import { sendContactEnquiryEmail } from '../services/mailer.js'
import { parseListLimit, parseListSkip } from '../utils/queryLimits.js'

function normalizeContactPayload(body = {}) {
  return {
    name: String(body.name || '').trim(),
    email: String(body.email || '').trim().toLowerCase(),
    phone: String(body.phone || '').trim(),
    company: String(body.company || '').trim(),
    service: String(body.service || '').trim(),
    message: String(body.message || '').trim(),
    source: String(body.source || 'website').trim() || 'website',
    page: String(body.page || '/contact').trim() || '/contact',
  }
}

export async function createLead(req, res, next) {
  try {
    const payload = normalizeContactPayload(req.body)
    const isContactForm = payload.source === 'contact'

    if (!payload.email || !payload.name || !payload.message) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and message are required.',
      })
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      })
    }

    if (isContactForm && !payload.phone) {
      return res.status(400).json({
        success: false,
        message: 'Phone number is required.',
      })
    }

    if (isContactForm && !payload.service) {
      return res.status(400).json({
        success: false,
        message: 'Please select the service you are interested in.',
      })
    }

    const lead = await Lead.create(payload)

    let emailDelivered = false
    try {
      await sendContactEnquiryEmail(payload)
      lead.emailedAt = new Date()
      lead.emailError = undefined
      await lead.save()
      emailDelivered = true
    } catch (mailErr) {
      lead.emailError = mailErr.message || 'Failed to send enquiry email'
      await lead.save()
      console.error('[mailer] contact enquiry failed:', mailErr.message)
    }

    // Persistence succeeded — do not fail the public form just because SMTP is down.
    res.status(201).json({
      success: true,
      message: emailDelivered
        ? 'Thank you — your message has been sent to our team.'
        : 'Thank you — your message has been received. Our team will follow up shortly.',
      data: { id: lead._id, emailDelivered },
    })
  } catch (err) {
    next(err)
  }
}

export async function listLeads(req, res, next) {
  try {
    const filter = {}
    if (req.query.status) filter.status = req.query.status
    const limit = parseListLimit(req.query, { defaultLimit: 100 })
    const skip = parseListSkip(req.query)
    const leads = await Lead.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean()
    res.json({ success: true, count: leads.length, data: leads })
  } catch (err) {
    next(err)
  }
}

export async function updateLead(req, res, next) {
  try {
    const lead = await Lead.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    })
    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found' })
    }
    res.json({ success: true, message: 'Lead updated.', data: lead })
  } catch (err) {
    next(err)
  }
}

export async function deleteLead(req, res, next) {
  try {
    const lead = await Lead.findByIdAndDelete(req.params.id)
    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found' })
    }
    res.json({ success: true, message: 'Lead deleted.' })
  } catch (err) {
    next(err)
  }
}
