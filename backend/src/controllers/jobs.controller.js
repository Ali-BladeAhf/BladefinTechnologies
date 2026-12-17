import Job from '../models/Job.js'
import { parseListLimit, parseListSkip } from '../utils/queryLimits.js'

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export async function listJobs(req, res, next) {
  try {
    const filter = {}

    if (req.query.open === 'true') filter.isOpen = true
    if (req.query.open === 'false') filter.isOpen = false

    const clipStyle = Number(req.query.clipStyle)
    if (Number.isFinite(clipStyle) && clipStyle >= 1 && clipStyle <= 5) {
      filter.clipStyle = clipStyle
    }

    // Prefer explicit job-name search; `search` / `q` also match name + related fields
    const name = String(req.query.name || '').trim()
    const search = String(req.query.search || req.query.q || '').trim()

    // Cap regex length to avoid ReDoS-style expensive queries.
    if (name && name.length > 80) {
      return res.status(400).json({
        success: false,
        message: 'Search term is too long.',
      })
    }
    if (search && search.length > 80) {
      return res.status(400).json({
        success: false,
        message: 'Search term is too long.',
      })
    }

    if (name) {
      const nameRx = new RegExp(escapeRegex(name), 'i')
      filter.title = nameRx
    } else if (search) {
      const searchRx = new RegExp(escapeRegex(search), 'i')
      filter.$or = [
        { title: searchRx },
        { slug: searchRx },
        { department: searchRx },
        { location: searchRx },
        { text: searchRx },
        { description: searchRx },
        { experience: searchRx },
      ]
    }

    const limit = parseListLimit(req.query, { defaultLimit: 100 })
    const skip = parseListSkip(req.query)
    const jobs = await Job.find(filter)
      .sort({ order: 1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean()
    res.json({ success: true, count: jobs.length, data: jobs })
  } catch (err) {
    next(err)
  }
}

export async function getJob(req, res, next) {
  try {
    const job = await Job.findById(req.params.id)
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found' })
    }
    res.json({ success: true, data: job })
  } catch (err) {
    next(err)
  }
}

export async function createJob(req, res, next) {
  try {
    const job = await Job.create(req.body)
    res.status(201).json({ success: true, data: job })
  } catch (err) {
    next(err)
  }
}

export async function updateJob(req, res, next) {
  try {
    const job = await Job.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    })
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found' })
    }
    res.json({ success: true, data: job })
  } catch (err) {
    next(err)
  }
}

export async function deleteJob(req, res, next) {
  try {
    const job = await Job.findByIdAndDelete(req.params.id)
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found' })
    }
    res.json({ success: true, message: 'Job deleted' })
  } catch (err) {
    next(err)
  }
}
