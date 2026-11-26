import { Router } from 'express'
import {
  deleteSetting,
  listSettings,
  upsertSetting,
} from '../controllers/settings.controller.js'
import { authorize, protectCms } from '../middleware/auth.js'

const router = Router()

router.get('/', listSettings)
router.put('/', protectCms, authorize('admin', 'editor'), upsertSetting)
router.delete('/:key', protectCms, authorize('admin', 'editor'), deleteSetting)

export default router
