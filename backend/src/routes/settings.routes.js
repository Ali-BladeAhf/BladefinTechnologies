import { Router } from 'express'
import {
  deleteSetting,
  listSettings,
  upsertSetting,
} from '../controllers/settings.controller.js'
import { protectCms, requirePermission } from '../middleware/auth.js'

const router = Router()
const canManage = [protectCms, requirePermission('settings.write')]

router.get('/', listSettings)
router.put('/', ...canManage, upsertSetting)
router.delete('/:key', ...canManage, deleteSetting)

export default router
