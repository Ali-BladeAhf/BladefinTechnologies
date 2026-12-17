import {
  getSectionModel,
  CareersMeta,
  CAREERS_SECTION_KEYS,
  isCareersSectionKey,
} from '../models/careers/index.js'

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
  let meta = await CareersMeta.findOne({ key: 'careers' })
  if (!meta) {
    meta = await CareersMeta.create({
      key: 'careers',
      title: 'Careers Page',
      order: [...CAREERS_SECTION_KEYS],
      status: 'published',
    })
  }
  return meta
}

export async function getCareersPage(req, res, next) {
  try {
    const meta = await getOrCreateMeta()
    const sections = {}

    await Promise.all(
      CAREERS_SECTION_KEYS.map(async (key) => {
        const Model = getSectionModel(key)
        const doc = await Model.findOne({ sectionKey: key }).lean()
        if (doc) sections[key] = toSectionPayload(doc)
      })
    )

    const order =
      Array.isArray(meta.order) && meta.order.length
        ? meta.order.filter((id) => sections[id] || isCareersSectionKey(id))
        : CAREERS_SECTION_KEYS.filter((id) => sections[id])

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

export async function getCareersMeta(req, res, next) {
  try {
    const meta = await getOrCreateMeta()
    res.json({ success: true, data: meta })
  } catch (err) {
    next(err)
  }
}

export async function upsertCareersMeta(req, res, next) {
  try {
    const { title, order, status } = req.body || {}
    const meta = await CareersMeta.findOneAndUpdate(
      { key: 'careers' },
      {
        key: 'careers',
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

export async function upsertCareersPage(req, res, next) {
  try {
    const payload = req.body?.data ?? req.body ?? {}
    const title = req.body?.title || payload.title || 'Careers Page'
    const status = req.body?.status || payload.status || 'published'
    const order = Array.isArray(payload.order)
      ? payload.order
      : CAREERS_SECTION_KEYS
    const sections = payload.sections || {}

    const meta = await CareersMeta.findOneAndUpdate(
      { key: 'careers' },
      { key: 'careers', title, order, status },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    )

    const savedSections = {}
    for (const sectionId of Object.keys(sections)) {
      if (!isCareersSectionKey(sectionId)) continue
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

export async function getCareersSection(req, res, next) {
  try {
    const sectionId = req.params.sectionId
    if (!isCareersSectionKey(sectionId)) {
      return res
        .status(404)
        .json({ success: false, message: 'Unknown careers section' })
    }
    const Model = getSectionModel(sectionId)
    const doc = await Model.findOne({ sectionKey: sectionId })
    res.json({ success: true, data: toSectionPayload(doc) })
  } catch (err) {
    next(err)
  }
}

export async function upsertCareersSection(req, res, next) {
  try {
    const sectionId = req.params.sectionId
    if (!isCareersSectionKey(sectionId)) {
      return res
        .status(400)
        .json({ success: false, message: 'Unknown careers section' })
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

export async function deleteCareersSection(req, res, next) {
  try {
    const sectionId = req.params.sectionId
    if (!isCareersSectionKey(sectionId)) {
      return res
        .status(400)
        .json({ success: false, message: 'Unknown careers section' })
    }

    const Model = getSectionModel(sectionId)
    const doc = await Model.findOneAndDelete({ sectionKey: sectionId })
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Section not found' })
    }

    const meta = await CareersMeta.findOne({ key: 'careers' })
    if (meta) {
      meta.order = meta.order.filter((id) => id !== sectionId)
      await meta.save()
    }

    res.json({ success: true, message: `Deleted careers section ${sectionId}` })
  } catch (err) {
    next(err)
  }
}
