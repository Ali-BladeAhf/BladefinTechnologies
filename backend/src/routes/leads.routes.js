import { Router } from 'express'
import {
  createLead,
  listLeads,
  updateLead,
} from '../controllers/leads.controller.js'
import { protect, requirePermission } from '../middleware/auth.js'

const router = Router()
const canView = [protect, requirePermission('leads.read')]

router.post('/', createLead)
router.get('/', ...canView, listLeads)
router.put('/:id', ...canView, updateLead)

export default router
