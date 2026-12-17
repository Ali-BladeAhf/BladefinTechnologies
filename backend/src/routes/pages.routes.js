import { Router } from 'express'
import {
  createPage,
  deletePage,
  getPageBySlug,
  listPages,
  updatePage,
} from '../controllers/pages.controller.js'
import { protect, requirePermission } from '../middleware/auth.js'
import { publicCache } from '../middleware/publicCache.js'

const router = Router()
const canManage = [protect, requirePermission('home.write')]

router.get('/', publicCache(45), listPages)
router.get('/:slug', publicCache(45), getPageBySlug)
router.post('/', ...canManage, createPage)
router.put('/:id', ...canManage, updatePage)
router.delete('/:id', ...canManage, deletePage)

export default router
