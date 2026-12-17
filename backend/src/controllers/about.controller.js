import {
  getSectionModel,
  AboutMeta,
  ABOUT_SECTION_KEYS,
  isAboutSectionKey,
} from '../models/about/index.js'

function toSectionPayload(doc) {
  if (!doc) return null
  const o = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc }
  const content = o.content && typeof o.content === 'object' ? o.content : {}
  return {
    ...content,
    id: o.sectionKey || content.id,
    label: o.label ?? content.label,
    enabled: o.enabled !== false,
  }
}

function splitSectionInput(sectionId, body) {
  const raw = body?.section ?? body?.data ?? body ?? {}
  const {
    id,
    label,
    enabled,
    status,
    sectionKey,
    _id,
    __v,
    createdAt,
    updatedAt,
    ...content
  } = raw

  return {
    sectionKey: sectionId,
    label: label ?? body?.label ?? sectionId,
    enabled: enabled !== false,
    status: status || body?.status || 'published',
    content: {
      ...content,
      id: sectionId,
      label: label ?? body?.label ?? sectionId,
      enabled: enabled !== false,
    },
  }
}

async function getOrCreateMeta() {
  let meta = await AboutMeta.findOne({ key: 'about' })
  if (!meta) {
    meta = await AboutMeta.create({
      key: 'about',
      title: 'About Page',
      order: [...ABOUT_SECTION_KEYS],
      status: 'published',
    })
  }
  return meta
}

/** GET /api/about — assembled page (order + all section docs). */
export async function getAboutPage(req, res, next) {
  try {
    const meta = await getOrCreateMeta()
    const sections = {}

    await Promise.all(
      ABOUT_SECTION_KEYS.map(async (key) => {
        const Model = getSectionModel(key)
        const doc = await Model.findOne({ sectionKey: key }).lean()
        if (doc) sections[key] = toSectionPayload(doc)
      })
    )

    const order =
      Array.isArray(meta.order) && meta.order.length
        ? meta.order.filter((id) => sections[id] || isAboutSectionKey(id))
        : ABOUT_SECTION_KEYS.filter((id) => sections[id])

    res.json({
      success: true,
      data: {
        title: meta.title,
        status: meta.status,
        order,
        sections,
        meta: {
          _id: meta._id,
          updatedAt: meta.updatedAt,
        },
      },
    })
  } catch (err) {
    next(err)
  }
}

/** GET /api/about/meta */
export async function getAboutMeta(req, res, next) {
  try {
    const meta = await getOrCreateMeta()
    res.json({ success: true, data: meta })
  } catch (err) {
    next(err)
  }
}

/** PUT /api/about/meta */
export async function upsertAboutMeta(req, res, next) {
  try {
    const { title, order, status } = req.body || {}
    const meta = await AboutMeta.findOneAndUpdate(
      { key: 'about' },
      {
        key: 'about',
        ...(title != null ? { title } : {}),
        ...(Array.isArray(order) ? { order } : {}),
        ...(status ? { status } : {}),
      },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    )
    res.json({ success: true, data: meta })
  } catch (err) {
    next(err)
  }
}

/** PUT /api/about — save meta + every section (CMS save all). */
export async function upsertAboutPage(req, res, next) {
  try {
    const payload = req.body?.data ?? req.body ?? {}
    const title = req.body?.title || payload.title || 'About Page'
    const status = req.body?.status || payload.status || 'published'
    const order = Array.isArray(payload.order) ? payload.order : ABOUT_SECTION_KEYS
    const sections = payload.sections || {}

    const meta = await AboutMeta.findOneAndUpdate(
      { key: 'about' },
      { key: 'about', title, order, status },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    )

    const savedSections = {}
    for (const sectionId of Object.keys(sections)) {
      if (!isAboutSectionKey(sectionId)) continue
      const Model = getSectionModel(sectionId)
      const fields = splitSectionInput(sectionId, sections[sectionId])
      const doc = await Model.findOneAndUpdate(
        { sectionKey: sectionId },
        fields,
        { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
      )
      savedSections[sectionId] = toSectionPayload(doc)
    }

    res.json({
      success: true,
      data: {
        title: meta.title,
        status: meta.status,
        order: meta.order,
        sections: savedSections,
      },
    })
  } catch (err) {
    next(err)
  }
}

/** GET /api/about/:sectionId */
export async function getAboutSection(req, res, next) {
  try {
    const sectionId = req.params.sectionId
    if (!isAboutSectionKey(sectionId)) {
      return res.status(404).json({ success: false, message: 'Unknown about section' })
    }
    const Model = getSectionModel(sectionId)
    const doc = await Model.findOne({ sectionKey: sectionId })
    // Soft-empty when not seeded yet — avoids noisy 404s on public boot.
    res.json({ success: true, data: toSectionPayload(doc) })
  } catch (err) {
    next(err)
  }
}

/** PUT /api/about/:sectionId */
export async function upsertAboutSection(req, res, next) {
  try {
    const sectionId = req.params.sectionId
    if (!isAboutSectionKey(sectionId)) {
      return res.status(400).json({ success: false, message: 'Unknown about section' })
    }

    const Model = getSectionModel(sectionId)
    const fields = splitSectionInput(sectionId, req.body)
    const doc = await Model.findOneAndUpdate(
      { sectionKey: sectionId },
      fields,
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    )

    const meta = await getOrCreateMeta()
    if (!meta.order.includes(sectionId)) {
      meta.order = [...meta.order, sectionId]
      await meta.save()
    }

    res.json({ success: true, data: toSectionPayload(doc) })
  } catch (err) {
    next(err)
  }
}

/** DELETE /api/about/:sectionId */
export async function deleteAboutSection(req, res, next) {
  try {
    const sectionId = req.params.sectionId
    if (!isAboutSectionKey(sectionId)) {
      return res.status(400).json({ success: false, message: 'Unknown about section' })
    }

    const Model = getSectionModel(sectionId)
    const doc = await Model.findOneAndDelete({ sectionKey: sectionId })
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Section not found' })
    }

    const meta = await AboutMeta.findOne({ key: 'about' })
    if (meta) {
      meta.order = meta.order.filter((id) => id !== sectionId)
      await meta.save()
    }

    res.json({ success: true, message: `Deleted about section ${sectionId}` })
  } catch (err) {
    next(err)
  }
}
