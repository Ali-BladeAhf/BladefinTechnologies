import { Router } from 'express'
import {
  deleteHomeSection,
  getHomeMeta,
  getHomePage,
  getHomeSection,
  upsertHomeMeta,
  upsertHomePage,
  upsertHomeSection,
} from '../controllers/home.controller.js'
import { protectCms, requirePermission } from '../middleware/auth.js'
import { publicCache } from '../middleware/publicCache.js'

const router = Router()
const canManage = [protectCms, requirePermission('home.write')]

router.get('/', publicCache(45), getHomePage)
router.get('/meta', publicCache(45), getHomeMeta)
router.put('/meta', ...canManage, upsertHomeMeta)
router.put('/', ...canManage, upsertHomePage)

router.get('/:sectionId', getHomeSection)
router.put('/:sectionId', ...canManage, upsertHomeSection)
router.patch('/:sectionId', ...canManage, upsertHomeSection)
router.delete('/:sectionId', ...canManage, deleteHomeSection)

export default router
