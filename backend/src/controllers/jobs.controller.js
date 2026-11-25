import Job from '../models/Job.js'

export async function listJobs(req, res, next) {
  try {
    const filter = {}
    if (req.query.open === 'true') filter.isOpen = true
    if (req.query.open === 'false') filter.isOpen = false
    const jobs = await Job.find(filter).sort({ order: 1, createdAt: -1 })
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
