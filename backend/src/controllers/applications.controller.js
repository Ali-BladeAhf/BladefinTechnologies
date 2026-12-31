import mongoose from 'mongoose'
import Application from '../models/Application.js'
import { sendCareersApplicationEmail } from '../services/mailer.js'
import { persistMulterFile } from '../services/objectStore.js'
import { parseListLimit, parseListSkip } from '../utils/queryLimits.js'

async function persistApplication(payload, stored) {
  try {
    return await Application.create({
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
  } catch (dbErr) {
    console.error('[applications] save failed:', dbErr.message)
    return null
  }
}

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

    let stored
    try {
      stored = await persistMulterFile(req.file, 'applications')
    } catch (storeErr) {
      console.error('[applications] cv persist failed:', storeErr.message)
      stored = {
        originalName: req.file.originalname,
        filename: String(req.file.originalname || 'cv').replace(/[^\w.-]+/g, '_'),
        mimeType: req.file.mimetype,
        size: req.file.size,
        url: '',
      }
    }

    let application = await persistApplication(payload, stored)
    if (!application) {
      application = await persistApplication(payload, stored)
    }

    let emailDelivered = false
    try {
      await sendCareersApplicationEmail(payload, {
        filename: stored.originalName,
        content: req.file.buffer,
        contentType: stored.mimeType,
      })
      emailDelivered = true
      if (application) {
        application.emailedAt = new Date()
        application.emailError = undefined
        await application.save()
      }
    } catch (mailErr) {
      if (application) {
        application.emailError = mailErr.message || 'Failed to send application email'
        await application.save()
      }
      console.error('[mailer] careers application failed:', mailErr.message)
    }

    if (!application && emailDelivered) {
      application = await persistApplication(payload, stored)
      if (application) {
        application.emailedAt = new Date()
        application.emailError = undefined
        await application.save()
      }
    }

    if (!application && !emailDelivered) {
      return res.status(503).json({
        success: false,
        message:
          'We could not receive your application just now. Please try again or email hr@bladefintechnologies.com.',
      })
    }

    const applicationId = application?._id
      ? String(application._id)
      : new mongoose.Types.ObjectId().toString()

    res.status(201).json({
      success: true,
      message: emailDelivered
        ? 'Thank you — your application has been sent to our hiring team.'
        : 'Thank you — your application has been received. Our hiring team will follow up shortly.',
      data: {
        id: applicationId,
        emailDelivered,
        persisted: Boolean(application),
      },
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
