import path from 'path'
import Media from '../models/Media.js'
import env from '../config/env.js'

export async function listMedia(req, res, next) {
  try {
    const filter = {}
    if (req.query.folder) filter.folder = req.query.folder
    const items = await Media.find(filter).sort({ createdAt: -1 })
    res.json({ success: true, count: items.length, data: items })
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

export async function deleteMedia(req, res, next) {
  try {
    const media = await Media.findByIdAndDelete(req.params.id)
    if (!media) {
      return res.status(404).json({ success: false, message: 'Media not found' })
    }
    res.json({ success: true, message: 'Media deleted' })
  } catch (err) {
    next(err)
  }
}
