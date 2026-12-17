import { Router } from 'express'
import {
  createLead,
  deleteLead,
  listLeads,
  updateLead,
} from '../controllers/leads.controller.js'
import { protect, requirePermission } from '../middleware/auth.js'
import { formLimiter } from '../middleware/rateLimit.js'

const router = Router()
const canView = [protect, requirePermission('leads.read')]
const canWrite = [protect, requirePermission('leads.write')]

router.post('/', formLimiter, createLead)
router.get('/', ...canView, listLeads)
router.put('/:id', ...canWrite, updateLead)
router.delete('/:id', ...canWrite, deleteLead)

export default router
