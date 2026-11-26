import crypto from 'crypto'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import Media from '../models/Media.js'
import Service from '../models/Service.js'
import Job from '../models/Job.js'
import Content from '../models/Content.js'
import env from '../config/env.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PUBLIC_IMAGES_DIR = path.resolve(
  __dirname,
  '../../../frontend/public/images',
)

const IMAGE_EXT = /\.(jpe?g|png|gif|webp|svg|avif)$/i

function refIdForUrl(url) {
  const hash = crypto.createHash('sha1').update(String(url)).digest('hex')
  return `ref-${hash}`
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function resolveDiskPath(url) {
  if (!url || typeof url !== 'string') return null
  const cleaned = url.replace(/^\/+/, '')
  return path.resolve(process.cwd(), cleaned)
}

function mimeFromName(name) {
  if (/\.svg(\?|$)/i.test(name)) return 'image/svg+xml'
  if (/\.png(\?|$)/i.test(name)) return 'image/png'
  if (/\.webp(\?|$)/i.test(name)) return 'image/webp'
  if (/\.gif(\?|$)/i.test(name)) return 'image/gif'
  if (/\.avif(\?|$)/i.test(name)) return 'image/avif'
  if (/\.jpe?g(\?|$)/i.test(name)) return 'image/jpeg'
  return 'image/*'
}

function folderFromPublicPath(relPath) {
  const top = String(relPath || '')
    .replace(/^\/+/, '')
    .split('/')[0]
    ?.toLowerCase()
  const map = {
    hero: 'home',
    home: 'home',
    about: 'about',
    industries: 'industries',
    work: 'work',
    contact: 'contact',
    careers: 'careers',
    services: 'services',
    logos: 'general',
    legal: 'legal',
  }
  return map[top] || 'general'
}

function upsertFound(found, { url, folder, alt = '', pathHint = '', source = 'page' }) {
  const cleanUrl = String(url || '').trim()
  if (!cleanUrl) return

  if (!found.has(cleanUrl)) {
    const name = cleanUrl.split('/').pop()?.split('?')[0] || cleanUrl
    let originalName = name
    try {
      originalName = decodeURIComponent(name)
    } catch {
      originalName = name
    }
    found.set(cleanUrl, {
      _id: refIdForUrl(cleanUrl),
      filename: name,
      originalName,
      mimeType: mimeFromName(name),
      size: 0,
      url: cleanUrl,
      alt: String(alt || ''),
      folder: folder || 'general',
      source,
      pathHint,
      createdAt: null,
      referenced: true,
    })
    return
  }

  const existing = found.get(cleanUrl)
  if (alt && !existing.alt) existing.alt = String(alt)
  if (
    existing.folder === 'general' &&
    folder &&
    folder !== 'general'
  ) {
    existing.folder = folder
  }
}

const IMAGE_KEY_HINT =
  /^(src|url|image|imageurl|panelimage|photo|thumbnail|poster|background|logo|icon|avatar|media)$/i

function looksLikeMediaUrl(value) {
  if (typeof value !== 'string') return false
  const v = value.trim()
  if (!v || v.length < 4) return false
  if (v.startsWith('data:')) return false
  if (/^https?:\/\//i.test(v)) {
    return (
      IMAGE_EXT.test(v) ||
      /\/(image|images|photo|photos|media|uploads|iconify)\b/i.test(v) ||
      /images\.unsplash|pexels\.com|pixabay\.com|cdn\./i.test(v)
    )
  }
  if (v.startsWith('/uploads/') || v.startsWith('/images/')) return true
  return IMAGE_EXT.test(v)
}

function walkForMedia(value, folder, found, pathHint = '') {
  if (value == null) return

  if (typeof value === 'string') {
    if (looksLikeMediaUrl(value)) {
      upsertFound(found, { url: value, folder, pathHint, source: 'page' })
    }
    return
  }

  if (Array.isArray(value)) {
    value.forEach((item, index) =>
      walkForMedia(item, folder, found, `${pathHint}[${index}]`),
    )
    return
  }

  if (typeof value === 'object') {
    // Prefer { src, alt } / { url, alt } / { image, alt } pairs used across CMS pages
    const candidate =
      (typeof value.src === 'string' && value.src) ||
      (typeof value.url === 'string' && value.url) ||
      (typeof value.image === 'string' && value.image) ||
      (typeof value.panelImage === 'string' && value.panelImage) ||
      ''
    if (candidate && looksLikeMediaUrl(candidate)) {
      upsertFound(found, {
        url: candidate,
        folder,
        alt: value.alt || value.title || '',
        pathHint,
        source: 'page',
      })
    }

    for (const [key, child] of Object.entries(value)) {
      if (key === 'src' || key === 'url') continue
      if (IMAGE_KEY_HINT.test(key) || typeof child === 'object') {
        walkForMedia(
          child,
          folder,
          found,
          pathHint ? `${pathHint}.${key}` : key,
        )
      } else if (typeof child === 'string' && looksLikeMediaUrl(child)) {
        walkForMedia(
          child,
          folder,
          found,
          pathHint ? `${pathHint}.${key}` : key,
        )
      }
    }
  }
}

function collectPublicSiteImages(found) {
  if (!fs.existsSync(PUBLIC_IMAGES_DIR)) return

  const walkDir = (dir, relBase = '') => {
    let entries = []
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue
      const abs = path.join(dir, entry.name)
      const rel = relBase ? `${relBase}/${entry.name}` : entry.name
      if (entry.isDirectory()) {
        walkDir(abs, rel)
        continue
      }
      if (!IMAGE_EXT.test(entry.name)) continue
      const url = `/images/${rel.replace(/\\/g, '/')}`
      let size = 0
      try {
        size = fs.statSync(abs).size
      } catch {
        size = 0
      }
      upsertFound(found, {
        url,
        folder: folderFromPublicPath(rel),
        pathHint: 'public/images',
        source: 'site',
      })
      const item = found.get(url)
      if (item) {
        item.size = size
        item.source = item.source === 'page' ? 'page' : 'site'
      }
    }
  }

  walkDir(PUBLIC_IMAGES_DIR)
}

async function collectPageMedia() {
  const found = new Map()

  // Static files shipped with the public Next.js site
  collectPublicSiteImages(found)

  const [services, jobs, contents] = await Promise.all([
    Service.find({}).lean(),
    Job.find({}).lean(),
    Content.find({}).lean(),
  ])

  for (const service of services) {
    walkForMedia(service, 'services', found, service.slug || service.title)
  }
  for (const job of jobs) {
    walkForMedia(job, 'careers', found, job.slug || job.title)
  }
  for (const doc of contents) {
    const key = String(doc.key || '')
    const folder = key.startsWith('legal')
      ? 'legal'
      : key.split(/[_-]/)[0] || 'content'
    walkForMedia(doc.data, folder, found, doc.key)
  }

  // Sectioned page models (home, about, industries, work, contact, careers)
  const sectionBundles = [
    ['home', () => import('../models/home/index.js')],
    ['about', () => import('../models/about/index.js')],
    ['industries', () => import('../models/industries/index.js')],
    ['work', () => import('../models/work/index.js')],
    ['contact', () => import('../models/contact/index.js')],
    ['careers', () => import('../models/careers/index.js')],
  ]

  for (const [folder, load] of sectionBundles) {
    try {
      const mod = await load()
      const models = []
      if (mod.HomeMeta) models.push(mod.HomeMeta)
      if (mod.AboutMeta) models.push(mod.AboutMeta)
      if (mod.IndustriesMeta) models.push(mod.IndustriesMeta)
      if (mod.WorkMeta) models.push(mod.WorkMeta)
      if (mod.ContactMeta) models.push(mod.ContactMeta)
      if (mod.CareersMeta) models.push(mod.CareersMeta)
      if (mod.sectionModels) {
        models.push(...Object.values(mod.sectionModels))
      }
      for (const Model of models) {
        if (!Model || typeof Model.find !== 'function') continue
        const rows = await Model.find({}).lean()
        for (const row of rows) {
          walkForMedia(row, folder, found, row.id || row.key || folder)
        }
      }
    } catch {
      /* section pack optional */
    }
  }

  return [...found.values()]
}

export async function listMedia(req, res, next) {
  try {
    const filter = {}
    if (req.query.folder) {
      filter.folder = String(req.query.folder).trim()
    }

    const q = String(req.query.q || req.query.search || '').trim()
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i')
      filter.$or = [
        { originalName: rx },
        { filename: rx },
        { alt: rx },
        { folder: rx },
        { mimeType: rx },
        { url: rx },
      ]
    }

    const uploaded = await Media.find(filter).sort({ createdAt: -1 }).lean()
    const uploadedByUrl = new Map(uploaded.map((item) => [item.url, item]))

    // Include media already used on public/CMS pages (seed URLs + uploads)
    let referenced = []
    if (req.query.pages !== '0') {
      referenced = await collectPageMedia()
    }

    const folderFilter = filter.folder
    const qLower = q.toLowerCase()

    const merged = []
    const seen = new Set()

    for (const item of uploaded) {
      seen.add(item.url)
      merged.push({ ...item, source: 'library', referenced: false })
    }

    for (const item of referenced) {
      if (seen.has(item.url)) continue
      if (folderFilter && item.folder !== folderFilter) continue
      if (
        qLower &&
        !`${item.originalName} ${item.filename} ${item.folder} ${item.url}`
          .toLowerCase()
          .includes(qLower)
      ) {
        continue
      }
      // Prefer real Media row if URL matches filter edge cases
      if (uploadedByUrl.has(item.url)) continue
      seen.add(item.url)
      merged.push(item)
    }

    const total = merged.length
    const uploads = merged.filter((item) => !item.referenced).length
    const siteAssets = merged.filter((item) => item.referenced).length

    const rawLimit = Number.parseInt(String(req.query.limit ?? ''), 10)
    const rawPage = Number.parseInt(String(req.query.page ?? ''), 10)
    const rawSkip = Number.parseInt(String(req.query.skip ?? ''), 10)

    const limit = Number.isFinite(rawLimit)
      ? Math.min(Math.max(rawLimit, 1), 100)
      : 24
    let page = Number.isFinite(rawPage) ? Math.max(rawPage, 1) : 1
    if (!Number.isFinite(rawPage) && Number.isFinite(rawSkip) && rawSkip >= 0) {
      page = Math.floor(rawSkip / limit) + 1
    }

    const totalPages = Math.max(1, Math.ceil(total / limit) || 1)
    if (page > totalPages) page = totalPages
    const skip = (page - 1) * limit
    const data = merged.slice(skip, skip + limit)

    res.json({
      success: true,
      count: data.length,
      total,
      page,
      limit,
      totalPages,
      stats: { total, uploads, siteAssets },
      data,
    })
  } catch (err) {
    next(err)
  }
}

export async function uploadMedia(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' })
    }

    const folder = (req.body.folder || 'general').replace(/[^a-z0-9-_]/gi, '')
    const relativeUrl = `/${env.uploadDir}/${folder}/${req.file.filename}`

    const media = await Media.create({
      filename: req.file.filename,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      url: relativeUrl,
      alt: req.body.alt || '',
      folder,
      uploadedBy: req.user?._id,
    })

    res.status(201).json({ success: true, data: media })
  } catch (err) {
    next(err)
  }
}

export async function updateMedia(req, res, next) {
  try {
    if (String(req.params.id).startsWith('ref-')) {
      return res.status(400).json({
        success: false,
        message: 'Page-referenced media cannot be edited here. Upload a library copy first.',
      })
    }

    const existing = await Media.findById(req.params.id)
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Media not found' })
    }

    const allowed = {}
    if (req.body.alt != null) allowed.alt = String(req.body.alt)
    if (req.body.folder != null) {
      allowed.folder = String(req.body.folder).replace(/[^a-z0-9-_]/gi, '')
    }

    if (req.file) {
      const folder = (
        allowed.folder ||
        existing.folder ||
        'general'
      ).replace(/[^a-z0-9-_]/gi, '')
      const relativeUrl = `/${env.uploadDir}/${folder}/${req.file.filename}`
      const previousPath = resolveDiskPath(existing.url)

      allowed.filename = req.file.filename
      allowed.originalName = req.file.originalname
      allowed.mimeType = req.file.mimetype
      allowed.size = req.file.size
      allowed.url = relativeUrl
      allowed.folder = folder

      if (
        previousPath &&
        previousPath.startsWith(path.resolve(process.cwd(), env.uploadDir)) &&
        previousPath !== resolveDiskPath(relativeUrl)
      ) {
        try {
          if (fs.existsSync(previousPath)) fs.unlinkSync(previousPath)
        } catch {
          /* keep DB update even if old file cleanup fails */
        }
      }
    }

    const media = await Media.findByIdAndUpdate(req.params.id, allowed, {
      new: true,
      runValidators: true,
    })
    res.json({ success: true, data: media })
  } catch (err) {
    next(err)
  }
}

export async function deleteMedia(req, res, next) {
  try {
    if (String(req.params.id).startsWith('ref-')) {
      return res.status(400).json({
        success: false,
        message: 'Page-referenced media is managed on its page, not deleted from the library.',
      })
    }

    const media = await Media.findByIdAndDelete(req.params.id)
    if (!media) {
      return res.status(404).json({ success: false, message: 'Media not found' })
    }

    const diskPath = resolveDiskPath(media.url)
    if (
      diskPath &&
      diskPath.startsWith(path.resolve(process.cwd(), env.uploadDir))
    ) {
      try {
        if (fs.existsSync(diskPath)) fs.unlinkSync(diskPath)
      } catch {
        /* DB row removed even if file cleanup fails */
      }
    }

    res.json({ success: true, message: 'Media deleted' })
  } catch (err) {
    next(err)
  }
}
