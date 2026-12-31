import Service from '../models/Service.js'
import { withSectionImages } from '../data/serviceGalleries.js'
import { parseListLimit, parseListSkip } from '../utils/queryLimits.js'

function mapService(doc) {
  const o = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc }
  return {
    ...o,
    id: o.legacyId || String(o._id),
    overview: withSectionImages(o.overview || {}, 'd365'),
    delivery: withSectionImages(o.delivery || {}, 'power'),
  }
}

function canSeeDrafts(req) {
  return Boolean(req.user)
}

export async function listServices(req, res, next) {
  try {
    const filter = {}
    // CMS: ?status=all returns every service; public defaults to published
    if (req.query.status === 'all') {
      if (!canSeeDrafts(req)) {
        filter.status = 'published'
      }
    } else if (req.query.status) {
      if (req.query.status !== 'published' && !canSeeDrafts(req)) {
        filter.status = 'published'
      } else {
        filter.status = req.query.status
      }
    } else {
      filter.status = 'published'
    }

    const limit = parseListLimit(req.query, { defaultLimit: 100 })
    const skip = parseListSkip(req.query)
    const services = await Service.find(filter)
      .sort({ order: 1, title: 1 })
      .skip(skip)
      .limit(limit)
      .lean()
    const data = services.map(mapService)
    res.json({ success: true, count: data.length, data })
  } catch (err) {
    next(err)
  }
}

export async function getServiceBySlug(req, res, next) {
  try {
    const service = await Service.findOne({
      slug: req.params.slug,
      status: 'published',
    }).lean()
    if (!service) {
      return res.status(404).json({ success: false, message: 'Service not found' })
    }
    res.json({ success: true, data: mapService(service) })
  } catch (err) {
    next(err)
  }
}

export async function createService(req, res, next) {
  try {
    const service = await Service.create(req.body)
    res.status(201).json({ success: true, data: service })
  } catch (err) {
    next(err)
  }
}

export async function updateService(req, res, next) {
  try {
    if (
      req.body.title != null &&
      !String(req.body.title || '').trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Service title is required.',
      })
    }

    const service = await Service.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    })
    if (!service) {
      return res.status(404).json({ success: false, message: 'Service not found' })
    }
    res.json({
      success: true,
      message: 'Service saved.',
      data: service,
    })
  } catch (err) {
    next(err)
  }
}

export async function deleteService(req, res, next) {
  try {
    const service = await Service.findByIdAndDelete(req.params.id)
    if (!service) {
      return res.status(404).json({ success: false, message: 'Service not found' })
    }
    res.json({ success: true, message: 'Service deleted' })
  } catch (err) {
    next(err)
  }
}
