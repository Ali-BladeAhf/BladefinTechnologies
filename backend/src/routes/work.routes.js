import { Router } from 'express'
import {
  deleteWorkSection,
  getWorkMeta,
  getWorkPage,
  getWorkSection,
  upsertWorkMeta,
  upsertWorkPage,
  upsertWorkSection,
} from '../controllers/work.controller.js'
import { protectCms, requirePermission } from '../middleware/auth.js'
import { publicCache } from '../middleware/publicCache.js'

const router = Router()
const canManage = [protectCms, requirePermission('work.write')]

router.get('/', publicCache(45), getWorkPage)
router.get('/meta', publicCache(45), getWorkMeta)
router.put('/meta', ...canManage, upsertWorkMeta)
router.put('/', ...canManage, upsertWorkPage)

router.get('/:sectionId', getWorkSection)
router.put('/:sectionId', ...canManage, upsertWorkSection)
router.patch('/:sectionId', ...canManage, upsertWorkSection)
router.delete('/:sectionId', ...canManage, deleteWorkSection)

export default router
