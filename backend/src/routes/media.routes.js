import { Router } from 'express'
import {
  deleteMedia,
  listMedia,
  updateMedia,
  uploadMedia,
} from '../controllers/media.controller.js'
import { authorize, protectCms } from '../middleware/auth.js'
import { upload } from '../middleware/upload.js'

const router = Router()

router.get('/', protectCms, listMedia)
router.post('/', protectCms, authorize('admin', 'editor'), upload.single('file'), uploadMedia)
router.put(
  '/:id',
  protectCms,
  authorize('admin', 'editor'),
  upload.single('file'),
  updateMedia,
)
router.delete('/:id', protectCms, authorize('admin', 'editor'), deleteMedia)

export default router
