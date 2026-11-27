import { Router } from 'express'
import {
  deleteMedia,
  listMedia,
  updateMedia,
  uploadMedia,
} from '../controllers/media.controller.js'
import { protectCms, requirePermission } from '../middleware/auth.js'
import { upload } from '../middleware/upload.js'

const router = Router()
const canRead = [protectCms, requirePermission('media.read', 'media.write')]
const canWrite = [protectCms, requirePermission('media.write', 'media.execute')]
const canDelete = [protectCms, requirePermission('media.execute')]

router.get('/', ...canRead, listMedia)
router.post('/', ...canWrite, upload.single('file'), uploadMedia)
router.put('/:id', ...canWrite, upload.single('file'), updateMedia)
router.delete('/:id', ...canDelete, deleteMedia)

export default router
