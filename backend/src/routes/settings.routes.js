import { Router } from 'express'
import {
  deleteSetting,
  listSettings,
  upsertSetting,
} from '../controllers/settings.controller.js'
import {
  optionalCmsAuth,
  protectCms,
  requirePermission,
} from '../middleware/auth.js'
import { publicCache } from '../middleware/publicCache.js'

const router = Router()
const canManage = [protectCms, requirePermission('settings.write')]

// Public: allowlisted branding/contact keys only. CMS JWT unlocks full list.
router.get('/', publicCache(60), optionalCmsAuth, listSettings)
router.put('/', ...canManage, upsertSetting)
router.delete('/:key', ...canManage, deleteSetting)

export default router
