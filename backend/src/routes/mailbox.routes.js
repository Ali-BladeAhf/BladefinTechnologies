import { Router } from 'express'
import {
  composeMailboxMessage,
  deleteMailboxMessage,
  getMailboxMessage,
  getMailboxStatus,
  listMailboxMessages,
  syncMailboxMessages,
  updateMailboxMessage,
} from '../controllers/mailbox.controller.js'
import { protect, requirePermission } from '../middleware/auth.js'

const router = Router()
const canRead = [protect, requirePermission('leads.read')]
const canWrite = [protect, requirePermission('leads.write')]

router.get('/status', ...canRead, getMailboxStatus)
router.post('/sync', ...canWrite, syncMailboxMessages)
router.get('/messages', ...canRead, listMailboxMessages)
router.get('/messages/:id', ...canRead, getMailboxMessage)
router.post('/messages', ...canWrite, composeMailboxMessage)
router.patch('/messages/:id', ...canWrite, updateMailboxMessage)
router.delete('/messages/:id', ...canWrite, deleteMailboxMessage)

export default router
