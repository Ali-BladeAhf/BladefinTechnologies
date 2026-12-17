import {
  getSectionModel,
  HomeMeta,
  HOME_SECTION_KEYS,
  isHomeSectionKey,
} from '../models/home/index.js'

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
  let meta = await HomeMeta.findOne({ key: 'home' })
  if (!meta) {
    meta = await HomeMeta.create({
      key: 'home',
      title: 'Home Page',
      order: [...HOME_SECTION_KEYS],
      status: 'published',
    })
  }
  return meta
}

/** GET /api/home — assembled page (order + all section docs). */
export async function getHomePage(req, res, next) {
  try {
    const meta = await getOrCreateMeta()
    const sections = {}

    await Promise.all(
      HOME_SECTION_KEYS.map(async (key) => {
        const Model = getSectionModel(key)
        const doc = await Model.findOne({ sectionKey: key }).lean()
        if (doc) sections[key] = toSectionPayload(doc)
      })
    )

    const order = Array.isArray(meta.order) && meta.order.length
      ? meta.order.filter((id) => sections[id] || isHomeSectionKey(id))
      : HOME_SECTION_KEYS.filter((id) => sections[id])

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

/** GET /api/home/meta */
export async function getHomeMeta(req, res, next) {
  try {
    const meta = await getOrCreateMeta()
    res.json({ success: true, data: meta })
  } catch (err) {
    next(err)
  }
}

/** PUT /api/home/meta */
export async function upsertHomeMeta(req, res, next) {
  try {
    const { title, order, status } = req.body || {}
    const meta = await HomeMeta.findOneAndUpdate(
      { key: 'home' },
      {
        key: 'home',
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

/** PUT /api/home — save meta + every section (CMS save all). */
export async function upsertHomePage(req, res, next) {
  try {
    const payload = req.body?.data ?? req.body ?? {}
    const title = req.body?.title || payload.title || 'Home Page'
    const status = req.body?.status || payload.status || 'published'
    const order = Array.isArray(payload.order) ? payload.order : HOME_SECTION_KEYS
    const sections = payload.sections || {}

    const meta = await HomeMeta.findOneAndUpdate(
      { key: 'home' },
      { key: 'home', title, order, status },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    )

    const savedSections = {}
    for (const sectionId of Object.keys(sections)) {
      if (!isHomeSectionKey(sectionId)) continue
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
      message: 'Home page saved.',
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

/** GET /api/home/:sectionId */
export async function getHomeSection(req, res, next) {
  try {
    const sectionId = req.params.sectionId
    if (!isHomeSectionKey(sectionId)) {
      return res.status(404).json({ success: false, message: 'Unknown home section' })
    }
    const Model = getSectionModel(sectionId)
    const doc = await Model.findOne({ sectionKey: sectionId })
    // Soft-empty when not seeded yet — avoids noisy 404s on public boot.
    res.json({ success: true, data: toSectionPayload(doc) })
  } catch (err) {
    next(err)
  }
}

/** PUT /api/home/:sectionId */
export async function upsertHomeSection(req, res, next) {
  try {
    const sectionId = req.params.sectionId
    if (!isHomeSectionKey(sectionId)) {
      return res.status(400).json({ success: false, message: 'Unknown home section' })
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

    res.json({
      success: true,
      message: `Home section “${sectionId}” saved.`,
      data: toSectionPayload(doc),
    })
  } catch (err) {
    next(err)
  }
}

/** DELETE /api/home/:sectionId */
export async function deleteHomeSection(req, res, next) {
  try {
    const sectionId = req.params.sectionId
    if (!isHomeSectionKey(sectionId)) {
      return res.status(400).json({ success: false, message: 'Unknown home section' })
    }

    const Model = getSectionModel(sectionId)
    const doc = await Model.findOneAndDelete({ sectionKey: sectionId })
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Section not found' })
    }

    const meta = await HomeMeta.findOne({ key: 'home' })
    if (meta) {
      meta.order = meta.order.filter((id) => id !== sectionId)
      await meta.save()
    }

    res.json({ success: true, message: `Deleted home section ${sectionId}` })
  } catch (err) {
    next(err)
  }
}
