import Application from '../models/Application.js'
import { sendCareersApplicationEmail } from '../services/mailer.js'
import { persistMulterFile, readStoredFile } from '../services/objectStore.js'
import { parseListLimit, parseListSkip } from '../utils/queryLimits.js'

function normalizeApplicationPayload(body = {}) {
  return {
    fullName: String(body.fullName || body.name || '').trim(),
    email: String(body.email || '').trim().toLowerCase(),
    phone: String(body.phone || '').trim(),
    gender: String(body.gender || '').trim(),
    currentTitle: String(body.currentTitle || '').trim(),
    desiredRole: String(body.desiredRole || '').trim(),
    roleType: String(body.roleType || '').trim(),
    notes: String(body.notes || body.message || '').trim(),
  }
}

export async function createApplication(req, res, next) {
  try {
    const payload = normalizeApplicationPayload(req.body)

    if (!payload.fullName || !payload.email) {
      return res.status(400).json({
        success: false,
        message: 'Full name and email are required.',
      })
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      })
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please attach your CV before submitting.',
      })
    }

    const stored = await persistMulterFile(req.file, 'applications')
    const application = await Application.create({
      ...payload,
      source: 'careers',
      cv: {
        originalName: stored.originalName,
        filename: stored.filename,
        mimeType: stored.mimeType,
        size: stored.size,
        url: stored.url,
      },
    })

    try {
      const storedFile = await readStoredFile(stored.url)
      await sendCareersApplicationEmail(payload, {
        filename: stored.originalName,
        content: storedFile?.buffer || req.file.buffer,
        contentType: stored.mimeType,
      })
      application.emailedAt = new Date()
      application.emailError = undefined
      await application.save()
    } catch (mailErr) {
      application.emailError = mailErr.message || 'Failed to send application email'
      await application.save()
      console.error('[mailer] careers application failed:', mailErr.message)
      return res.status(502).json({
        success: false,
        message:
          'Your application was saved, but we could not email HR. Please try again shortly or write to hr@bladefintechnologies.com.',
        data: { id: application._id },
      })
    }

    res.status(201).json({
      success: true,
      message: 'Thank you — your application has been sent to our hiring team.',
      data: { id: application._id },
    })
  } catch (err) {
    next(err)
  }
}

export async function listApplications(req, res, next) {
  try {
    const filter = {}
    if (req.query.status) filter.status = req.query.status
    const limit = parseListLimit(req.query, { defaultLimit: 100 })
    const skip = parseListSkip(req.query)
    const applications = await Application.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean()
    res.json({ success: true, count: applications.length, data: applications })
  } catch (err) {
    next(err)
  }
}
