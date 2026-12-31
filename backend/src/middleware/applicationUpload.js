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

export function uploadApplicationCv(req, res, next) {
  applicationUpload.single('cv')(req, res, (err) => {
    if (!err) return next()
    err.statusCode = 400
    if (err.code === 'LIMIT_FILE_SIZE') {
      err.message = `CV must be ${env.maxFileSizeMb} MB or smaller.`
    } else if (!err.message) {
      err.message = 'Could not upload the CV. Please try a PDF under 10 MB.'
    }
    next(err)
  })
}
