import Content from '../models/Content.js'

export async function listContent(req, res, next) {
  try {
    const filter = {}
    if (req.query.status) filter.status = req.query.status
    else if (!req.user) filter.status = 'published'

    const items = await Content.find(filter).sort({ key: 1 }).lean()
    res.json({ success: true, count: items.length, data: items })
  } catch (err) {
    next(err)
  }
}

export async function getContentByKey(req, res, next) {
  try {
    const filter = { key: req.params.key.toLowerCase() }
    if (!req.user) filter.status = 'published'

    const item = await Content.findOne(filter).lean()
    if (!item) {
      return res.status(404).json({ success: false, message: 'Content not found' })
    }
    res.json({ success: true, data: item })
  } catch (err) {
    next(err)
  }
}

export async function upsertContent(req, res, next) {
  try {
    const key = (req.body.key || req.params.key || '').toLowerCase().trim()
    if (!key) {
      return res.status(400).json({ success: false, message: 'key is required' })
    }

    const item = await Content.findOneAndUpdate(
      { key },
      {
        key,
        title: req.body.title,
        data: req.body.data ?? {},
        status: req.body.status || 'published',
      },
      { new: true, upsert: true, runValidators: true }
    )

    res.json({
      success: true,
      message: 'Content saved.',
      data: item,
    })
  } catch (err) {
    next(err)
  }
}

export async function deleteContent(req, res, next) {
  try {
    const item = await Content.findOneAndDelete({
      key: req.params.key.toLowerCase(),
    })
    if (!item) {
      return res.status(404).json({ success: false, message: 'Content not found' })
    }
    res.json({ success: true, message: 'Content deleted' })
  } catch (err) {
    next(err)
  }
}

/** Patch one section inside a keyed document (e.g. home.sections.hero). */
export async function upsertContentSection(req, res, next) {
  try {
    const key = req.params.key.toLowerCase()
    const sectionId = req.params.sectionId
    const sectionData = req.body?.section ?? req.body?.data ?? req.body

    if (!sectionId) {
      return res.status(400).json({ success: false, message: 'sectionId is required' })
    }

    const item = await Content.findOne({ key })
    if (!item) {
      return res.status(404).json({ success: false, message: 'Content not found' })
    }

    const data = item.data && typeof item.data === 'object' ? { ...item.data } : {}
    const sections = { ...(data.sections || {}) }
    sections[sectionId] = {
      ...(sections[sectionId] || {}),
      ...sectionData,
      id: sectionId,
    }
    data.sections = sections
    if (!Array.isArray(data.order) || data.order.length === 0) {
      data.order = Object.keys(sections)
    } else if (!data.order.includes(sectionId)) {
      data.order = [...data.order, sectionId]
    }

    item.data = data
    item.markModified('data')
    await item.save()

    res.json({ success: true, data: item })
  } catch (err) {
    next(err)
  }
}

/** Remove one section from a keyed document. */
export async function deleteContentSection(req, res, next) {
  try {
    const key = req.params.key.toLowerCase()
    const sectionId = req.params.sectionId
    const item = await Content.findOne({ key })
    if (!item) {
      return res.status(404).json({ success: false, message: 'Content not found' })
    }

    const data = item.data && typeof item.data === 'object' ? { ...item.data } : {}
    const sections = { ...(data.sections || {}) }
    if (!sections[sectionId]) {
      return res.status(404).json({ success: false, message: 'Section not found' })
    }
    delete sections[sectionId]
    data.sections = sections
    data.order = Array.isArray(data.order)
      ? data.order.filter((id) => id !== sectionId)
      : Object.keys(sections)

    item.data = data
    item.markModified('data')
    await item.save()

    res.json({ success: true, data: item })
  } catch (err) {
    next(err)
  }
}
