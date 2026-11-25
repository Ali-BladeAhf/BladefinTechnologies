import { Router } from 'express'
import {
  deleteMedia,
  listMedia,
  uploadMedia,
} from '../controllers/media.controller.js'
import { authorize, protectCms } from '../middleware/auth.js'
import { upload } from '../middleware/upload.js'

const router = Router()

router.get('/', protectCms, listMedia)
router.post('/', protectCms, authorize('admin', 'editor'), upload.single('file'), uploadMedia)
router.delete('/:id', protectCms, authorize('admin', 'editor'), deleteMedia)

export default router
