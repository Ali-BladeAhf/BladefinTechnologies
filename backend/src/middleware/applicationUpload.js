import path from 'path'
import multer from 'multer'
import env from '../config/env.js'

const ALLOWED_EXT = /^(pdf|doc|docx|jpe?g|png)$/i
const ALLOWED_MIME = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg',
  'image/png',
])

export const applicationUpload = multer({
  storage: multer.memoryStorage(),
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
