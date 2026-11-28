import { Router } from 'express'
import authRoutes from './auth.routes.js'
import pagesRoutes from './pages.routes.js'
import servicesRoutes from './services.routes.js'
import jobsRoutes from './jobs.routes.js'
import mediaRoutes from './media.routes.js'
import settingsRoutes from './settings.routes.js'
import leadsRoutes from './leads.routes.js'
import mailboxRoutes from './mailbox.routes.js'
import applicationsRoutes from './applications.routes.js'
import contentRoutes from './content.routes.js'
import homeRoutes from './home.routes.js'
import aboutRoutes from './about.routes.js'
import industriesRoutes from './industries.routes.js'
import workRoutes from './work.routes.js'
import contactRoutes from './contact.routes.js'
import careersRoutes from './careers.routes.js'
import usersRoutes from './users.routes.js'
import rolesRoutes from './roles.routes.js'

const router = Router()

router.get('/health', (req, res) => {
  res.json({ success: true, message: 'Bladefin CMS API is running' })
})

router.use('/auth', authRoutes)
router.use('/users', usersRoutes)
router.use('/roles', rolesRoutes)
router.use('/pages', pagesRoutes)
router.use('/services', servicesRoutes)
router.use('/jobs', jobsRoutes)
router.use('/media', mediaRoutes)
router.use('/settings', settingsRoutes)
router.use('/leads', leadsRoutes)
router.use('/mailbox', mailboxRoutes)
router.use('/applications', applicationsRoutes)
router.use('/home', homeRoutes)
router.use('/about', aboutRoutes)
router.use('/industries', industriesRoutes)
router.use('/work', workRoutes)
router.use('/contact', contactRoutes)
router.use('/careers', careersRoutes)
router.use('/content', contentRoutes)

export default router

