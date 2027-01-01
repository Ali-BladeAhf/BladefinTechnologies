import fs from 'fs'
import path from 'path'
import mongoose from 'mongoose'
import env from '../config/env.js'

const SAFE_NAME = /[^a-z0-9._-]/gi

export function usesRemoteStore() {
  return Boolean(process.env.VERCEL) || process.env.STORAGE_DRIVER === 'gridfs'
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

export async function saveBuffer({
  folder = 'general',
  originalName,
  buffer,
  mimeType,
}) {
  const cleanFolder = String(folder || 'general').replace(/[^a-zA-Z0-9_-]/g, '') || 'general'
  const filename = safeFilename(originalName)
  const url = publicUrl(cleanFolder, filename)
  const key = keyFromUrl(url)

  if (usesRemoteStore()) {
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
  const key = keyFromUrl(url)
  if (!key) return null

  if (usesRemoteStore()) {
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
  const key = keyFromUrl(url)
  if (!key) return

  if (usesRemoteStore()) {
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
