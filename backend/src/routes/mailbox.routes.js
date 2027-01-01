import { Router } from 'express'
import {
  composeMailboxMessage,
  deleteMailboxMessage,
  getMailboxMessage,
  getMailboxStatus,
  getReplyDraft,
  listMailboxMessages,
  previewMailboxFile,
  replyMailboxMessage,
  syncMailboxMessages,
  updateMailboxMessage,
} from '../controllers/mailbox.controller.js'
import { protect, requirePermission } from '../middleware/auth.js'
import { heavyCmsLimiter } from '../middleware/rateLimit.js'
import { noStore } from '../middleware/publicCache.js'

const router = Router()
const canRead = [protect, requirePermission('mailbox.read')]
const canWrite = [protect, requirePermission('mailbox.write')]

router.use(noStore)
router.get('/status', ...canRead, getMailboxStatus)
router.post('/sync', heavyCmsLimiter, ...canWrite, syncMailboxMessages)
router.get('/messages', ...canRead, listMailboxMessages)
router.get('/preview-file', ...canRead, previewMailboxFile)
router.get('/messages/:id', ...canRead, getMailboxMessage)
router.get('/messages/:id/reply-draft', ...canRead, getReplyDraft)
router.post('/messages', ...canWrite, composeMailboxMessage)
router.post('/messages/:id/reply', ...canWrite, replyMailboxMessage)
router.patch('/messages/:id', ...canWrite, updateMailboxMessage)
router.delete('/messages/:id', ...canWrite, deleteMailboxMessage)

export default router
