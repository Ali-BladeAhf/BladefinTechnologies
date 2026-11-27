import { Router } from 'express'
import {
  createJob,
  deleteJob,
  getJob,
  listJobs,
  updateJob,
} from '../controllers/jobs.controller.js'
import { protectCms, requirePermission } from '../middleware/auth.js'

const router = Router()
const canManage = [protectCms, requirePermission('jobs.write')]

router.get('/', listJobs)
router.get('/:id', getJob)
router.post('/', ...canManage, createJob)
router.put('/:id', ...canManage, updateJob)
router.delete('/:id', ...canManage, deleteJob)

export default router
