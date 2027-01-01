import fs from 'fs'
import path from 'path'
import mongoose from 'mongoose'
import { v2 as cloudinary } from 'cloudinary'
import env from '../config/env.js'

const SAFE_NAME = /[^a-z0-9._-]/gi

let cloudinaryConfigured = false

export function hasCloudinaryConfig() {
  return Boolean(
    env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret,
  )
}

export function usesCloudinary() {
  if (env.storageDriver && env.storageDriver !== 'cloudinary') return false
  return hasCloudinaryConfig()
}

export function usesRemoteStore() {
  return usesCloudinary() || Boolean(process.env.VERCEL) || env.storageDriver === 'gridfs'
}

function usesGridFs() {
  return Boolean(process.env.VERCEL) || env.storageDriver === 'gridfs'
}

function ensureCloudinary() {
  if (!hasCloudinaryConfig()) {
    throw new Error(
      'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.',
    )
  }
  if (!cloudinaryConfigured) {
    cloudinary.config({
      cloud_name: env.cloudinary.cloudName,
      api_key: env.cloudinary.apiKey,
      api_secret: env.cloudinary.apiSecret,
      secure: true,
    })
    cloudinaryConfigured = true
  }
}

function uploadRoot() {
  return path.resolve(process.cwd(), env.uploadDir)
}

function safeFilename(originalName = 'file') {
  const safe = String(originalName).replace(SAFE_NAME, '_').toLowerCase() || 'file'
  return `${Date.now()}-${safe}`
}

function publicUrl(folder, filename) {
  return `/${env.uploadDir}/${folder}/${filename}`
}

function keyFromUrl(url) {
  const cleaned = String(url || '').replace(/^\/+/, '')
  const prefix = `${env.uploadDir}/`
  if (!cleaned.startsWith(prefix)) return null
  return cleaned
}

export function mimeFromName(name = '', fallback = 'application/octet-stream') {
  const value = String(name || '').toLowerCase().split('?')[0]
  if (value.endsWith('.pdf')) return 'application/pdf'
  if (value.endsWith('.png')) return 'image/png'
  if (value.endsWith('.jpg') || value.endsWith('.jpeg')) return 'image/jpeg'
  if (value.endsWith('.gif')) return 'image/gif'
  if (value.endsWith('.webp')) return 'image/webp'
  if (value.endsWith('.svg')) return 'image/svg+xml'
  if (value.endsWith('.docx')) {
    return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  }
  if (value.endsWith('.doc')) return 'application/msword'
  if (value.endsWith('.ics')) return 'text/calendar'
  return fallback
}

export function resolveStoredMime(url, storedMime) {
  const fallback =
    storedMime && storedMime !== 'application/octet-stream'
      ? storedMime
      : 'application/octet-stream'
  return mimeFromName(url, fallback)
}

function diskPathFromUrl(url) {
  const key = keyFromUrl(url)
  if (!key) return null
  const resolved = path.resolve(process.cwd(), key)
  if (!resolved.startsWith(uploadRoot())) return null
  return resolved
}

function isCloudinaryUrl(url) {
  return /^https:\/\/res\.cloudinary\.com\//i.test(String(url || ''))
}

function cloudinaryResourceType(mimeType = '', originalName = '') {
  const mime = String(mimeType).toLowerCase()
  const name = String(originalName).toLowerCase()
  if (mime.startsWith('image/') || /\.(jpe?g|png|gif|webp|svg)$/.test(name)) {
    return 'image'
  }
  if (mime.startsWith('video/') || /\.(mp4|webm)$/.test(name)) {
    return 'video'
  }
  return 'raw'
}

function parseCloudinaryUrl(url) {
  try {
    const parsed = new URL(url)
    const parts = parsed.pathname.split('/').filter(Boolean)
    // /<cloud>/<resource_type>/upload/v123/<public_id...>
    const uploadIndex = parts.indexOf('upload')
    if (uploadIndex < 1) return null
    const resourceType = parts[uploadIndex - 1] || 'image'
    let publicParts = parts.slice(uploadIndex + 1)
    if (publicParts[0] && /^v\d+$/.test(publicParts[0])) {
      publicParts = publicParts.slice(1)
    }
    if (!publicParts.length) return null
    let publicId = publicParts.join('/')
    if (resourceType === 'image' || resourceType === 'video') {
      publicId = publicId.replace(/\.[a-z0-9]+$/i, '')
    }
    return { resourceType, publicId }
  } catch {
    return null
  }
}

function bucket() {
  if (!mongoose.connection?.db) {
    throw new Error('MongoDB is not connected; cannot use GridFS uploads')
  }
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
    bucketName: 'uploads',
  })
}

async function saveToGridFs({ key, buffer, mimeType, originalName }) {
  await new Promise((resolve, reject) => {
    const stream = bucket().openUploadStream(key, {
      contentType: mimeType,
      metadata: { originalName, key },
    })
    stream.on('error', reject)
    stream.on('finish', resolve)
    stream.end(buffer)
  })
}

async function readFromGridFs(key) {
  const files = await bucket().find({ filename: key }).limit(1).toArray()
  if (!files.length) return null
  const chunks = []
  await new Promise((resolve, reject) => {
    bucket()
      .openDownloadStream(files[0]._id)
      .on('data', (chunk) => chunks.push(chunk))
      .on('error', reject)
      .on('end', resolve)
  })
  return {
    buffer: Buffer.concat(chunks),
    mimeType: files[0].contentType || 'application/octet-stream',
    size: files[0].length,
  }
}

async function deleteFromGridFs(key) {
  const files = await bucket().find({ filename: key }).toArray()
  for (const file of files) {
    await bucket().delete(file._id)
  }
}

async function saveToCloudinary({ folder, originalName, buffer, mimeType }) {
  ensureCloudinary()
  const resourceType = cloudinaryResourceType(mimeType, originalName)
  const publicId = safeFilename(originalName).replace(/\.[a-z0-9]+$/i, '')
  const result = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `${env.cloudinary.folder}/${folder}`,
        public_id: publicId,
        resource_type: resourceType,
        overwrite: false,
        use_filename: false,
        unique_filename: true,
      },
      (error, uploaded) => {
        if (error) reject(error)
        else resolve(uploaded)
      },
    )
    stream.end(buffer)
  })

  return {
    filename: result.public_id,
    originalName,
    mimeType,
    size: result.bytes || buffer.length,
    url: result.secure_url,
    folder,
  }
}

async function readFromCloudinary(url) {
  const response = await fetch(url)
  if (!response.ok) return null
  const buffer = Buffer.from(await response.arrayBuffer())
  return {
    buffer,
    mimeType: resolveStoredMime(
      url,
      response.headers.get('content-type') || 'application/octet-stream',
    ),
    size: buffer.length,
  }
}

async function deleteFromCloudinary(url) {
  const parsed = parseCloudinaryUrl(url)
  if (!parsed) return
  ensureCloudinary()
  await cloudinary.uploader.destroy(parsed.publicId, {
    resource_type: parsed.resourceType,
  })
}

export async function saveBuffer({
  folder = 'general',
  originalName,
  buffer,
  mimeType,
}) {
  const cleanFolder = String(folder || 'general').replace(/[^a-zA-Z0-9_-]/g, '') || 'general'

  if (usesCloudinary()) {
    return saveToCloudinary({
      folder: cleanFolder,
      originalName,
      buffer,
      mimeType: mimeType || 'application/octet-stream',
    })
  }

  const filename = safeFilename(originalName)
  const url = publicUrl(cleanFolder, filename)
  const key = keyFromUrl(url)

  if (usesGridFs()) {
    await saveToGridFs({
      key,
      buffer,
      mimeType: mimeType || 'application/octet-stream',
      originalName,
    })
  } else {
    const destDir = path.join(uploadRoot(), cleanFolder)
    fs.mkdirSync(destDir, { recursive: true })
    fs.writeFileSync(path.join(destDir, filename), buffer)
  }

  return {
    filename,
    originalName,
    mimeType,
    size: buffer.length,
    url,
    folder: cleanFolder,
  }
}

export async function persistMulterFile(file, folder) {
  if (!file) return null
  const buffer = file.buffer
    ? file.buffer
    : file.path
      ? fs.readFileSync(file.path)
      : null
  if (!buffer) {
    throw new Error('Uploaded file buffer is missing')
  }
  return saveBuffer({
    folder,
    originalName: file.originalname,
    buffer,
    mimeType: file.mimetype,
  })
}

export async function storedFileExists(url) {
  const stored = await readStoredFile(url)
  return Boolean(stored?.buffer?.length)
}

export async function readStoredFile(url) {
  if (isCloudinaryUrl(url)) {
    return readFromCloudinary(url)
  }

  const key = keyFromUrl(url)
  if (!key) return null

  if (usesGridFs()) {
    const stored = await readFromGridFs(key)
    if (!stored) return null
    return {
      ...stored,
      mimeType: resolveStoredMime(url, stored.mimeType),
    }
  }

  const diskPath = diskPathFromUrl(url)
  if (!diskPath || !fs.existsSync(diskPath)) return null
  const buffer = fs.readFileSync(diskPath)
  return {
    buffer,
    mimeType: resolveStoredMime(url),
    size: buffer.length,
  }
}

export async function deleteStoredFile(url) {
  if (isCloudinaryUrl(url)) {
    await deleteFromCloudinary(url)
    return
  }

  const key = keyFromUrl(url)
  if (!key) return

  if (usesGridFs()) {
    await deleteFromGridFs(key)
    return
  }

  const diskPath = diskPathFromUrl(url)
  if (diskPath && fs.existsSync(diskPath)) {
    fs.unlinkSync(diskPath)
  }
}

function uploadFrameAncestors() {
  const ancestors = new Set([
    "'self'",
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:3100',
    'https://bladefintechnologies.com',
    'https://www.bladefintechnologies.com',
    'https://*.vercel.app',
  ])
  for (const value of [env.clientUrl, ...(env.clientUrls || [])]) {
    const origin = String(value || '').replace(/\/$/, '')
    if (origin) ancestors.add(origin)
  }
  return [...ancestors].join(' ')
}

/** CMS pages run on a different origin than the API, so uploads must be embeddable. */
export function allowUploadEmbedding(_req, res, next) {
  res.removeHeader('X-Frame-Options')
  res.setHeader('Content-Security-Policy', `frame-ancestors ${uploadFrameAncestors()}`)
  next()
}

export async function serveStoredUpload(req, res, next) {
  try {
    const raw = decodeURIComponent(String(req.path || req.url || '').split('?')[0])
    const relative = raw
      .replace(new RegExp(`^/?${env.uploadDir}/?`), '')
      .replace(/^\/+/, '')
    const url = `/${env.uploadDir}/${relative}`
    const stored = await readStoredFile(url)
    if (!stored) {
      return res.status(404).json({ success: false, message: 'File not found' })
    }
    res.removeHeader('X-Frame-Options')
    res.setHeader('Content-Security-Policy', `frame-ancestors ${uploadFrameAncestors()}`)
    res.setHeader('Content-Type', resolveStoredMime(url, stored.mimeType))
    res.setHeader('Content-Disposition', 'inline')
    res.setHeader('Cache-Control', env.nodeEnv === 'production' ? 'public, max-age=86400' : 'no-store')
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin')
    return res.send(stored.buffer)
  } catch (err) {
    return next(err)
  }
}
