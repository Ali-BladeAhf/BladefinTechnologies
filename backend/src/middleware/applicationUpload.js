import fs from 'fs'
import path from 'path'
import multer from 'multer'
import env from '../config/env.js'

const applicationsRoot = path.resolve(process.cwd(), env.uploadDir, 'applications')

if (!fs.existsSync(applicationsRoot)) {
  fs.mkdirSync(applicationsRoot, { recursive: true })
}

const ALLOWED_EXT = /^(pdf|doc|docx|jpe?g|png)$/i
const ALLOWED_MIME = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg',
  'image/png',
])

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    cb(null, applicationsRoot)
  },
  filename(_req, file, cb) {
    const safe = file.originalname.replace(/[^a-z0-9._-]/gi, '_').toLowerCase()
    cb(null, `${Date.now()}-${safe}`)
  },
})

export const applicationUpload = multer({
  storage,
  limits: { fileSize: env.maxFileSizeMb * 1024 * 1024 },
  fileFilter(_req, file, cb) {
    const ext = path.extname(file.originalname).slice(1)
    if (ALLOWED_EXT.test(ext) || ALLOWED_MIME.has(file.mimetype)) {
      cb(null, true)
      return
    }
    cb(new Error('Unsupported CV file type. Use PDF, DOC, DOCX, JPG, or PNG.'))
  },
})
