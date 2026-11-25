import { Router } from 'express'
import {
  createPage,
  deletePage,
  getPageBySlug,
  listPages,
  updatePage,
} from '../controllers/pages.controller.js'
import { authorize, protect } from '../middleware/auth.js'

const router = Router()

router.get('/', listPages)
router.get('/:slug', getPageBySlug)
router.post('/', protect, authorize('admin', 'editor'), createPage)
router.put('/:id', protect, authorize('admin', 'editor'), updatePage)
router.delete('/:id', protect, authorize('admin'), deletePage)

export default router
