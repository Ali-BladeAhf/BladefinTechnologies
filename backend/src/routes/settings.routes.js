import { Router } from 'express'
import {
  deleteSetting,
  listSettings,
  upsertSetting,
} from '../controllers/settings.controller.js'
import { authorize, protect } from '../middleware/auth.js'

const router = Router()

router.get('/', listSettings)
router.put('/', protect, authorize('admin'), upsertSetting)
router.delete('/:key', protect, authorize('admin'), deleteSetting)

export default router
