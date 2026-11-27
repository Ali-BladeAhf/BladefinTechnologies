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

const router = Router()
const canManage = [protectCms, requirePermission('work.write')]

router.get('/', getWorkPage)
router.get('/meta', getWorkMeta)
router.put('/meta', ...canManage, upsertWorkMeta)
router.put('/', ...canManage, upsertWorkPage)

router.get('/:sectionId', getWorkSection)
router.put('/:sectionId', ...canManage, upsertWorkSection)
router.patch('/:sectionId', ...canManage, upsertWorkSection)
router.delete('/:sectionId', ...canManage, deleteWorkSection)

export default router
