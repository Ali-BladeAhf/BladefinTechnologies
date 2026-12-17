import { Router } from 'express'
import {
  createJob,
  deleteJob,
  getJob,
  listJobs,
  updateJob,
} from '../controllers/jobs.controller.js'
import { protectCms, requirePermission } from '../middleware/auth.js'
import { publicCache } from '../middleware/publicCache.js'

const router = Router()
const canManage = [protectCms, requirePermission('jobs.write')]

router.get('/', publicCache(45), listJobs)
router.get('/:id', publicCache(45), getJob)
router.post('/', ...canManage, createJob)
router.put('/:id', ...canManage, updateJob)
router.delete('/:id', ...canManage, deleteJob)

export default router
