import fs from 'fs'
import path from 'path'
import multer from 'multer'
import env from '../config/env.js'

const uploadRoot = path.resolve(process.cwd(), env.uploadDir)

if (!fs.existsSync(uploadRoot)) {
  fs.mkdirSync(uploadRoot, { recursive: true })
}

const storage = multer.diskStorage({
  destination(req, file, cb) {
    const folder = (req.body.folder || 'general').replace(/[^a-z0-9-_]/gi, '')
    const dest = path.join(uploadRoot, folder)
    fs.mkdirSync(dest, { recursive: true })
    cb(null, dest)
  },
  filename(req, file, cb) {
    const safe = file.originalname.replace(/[^a-z0-9._-]/gi, '_').toLowerCase()
    cb(null, `${Date.now()}-${safe}`)
  },
})

export const upload = multer({
  storage,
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
