import path from 'path'
import multer from 'multer'
import env from '../config/env.js'

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.maxFileSizeMb * 1024 * 1024 },
  fileFilter(req, file, cb) {
    const allowed = /jpeg|jpg|png|gif|webp|svg|pdf|mp4|webm/
    const ext = path.extname(file.originalname).slice(1).toLowerCase()
    if (allowed.test(ext) || allowed.test(file.mimetype)) {
      cb(null, true)
    } else {
      cb(new Error('Unsupported file type'))
    }
  },
})
