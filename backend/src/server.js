import app from './app.js'
import { connectDB } from './config/db.js'
import env from './config/env.js'
import { ensureRbacSeed } from './scripts/seedRbac.js'
import { upgradeStoredNotificationEmails } from './services/mailer.js'

async function start() {
  try {
    await connectDB()
    // Idempotent — keeps Administrator role + SMTP admin present after Railway redeploys.
    try {
      await ensureRbacSeed()
    } catch (seedErr) {
      console.error('RBAC ensure failed (API will still start):', seedErr.message)
    }
    // Upgrade old contact/careers email HTML to the current professional template
    upgradeStoredNotificationEmails()
      .then((result) => {
        if (result.upgraded) {
          console.log(
            `Mailbox templates upgraded: ${result.upgraded}/${result.scanned}`,
          )
        }
      })
      .catch((err) => {
        console.error('Mailbox template upgrade failed:', err.message)
      })
    app.listen(env.port, () => {
      console.log(`CMS API listening on http://localhost:${env.port}`)
      console.log(`Health check: http://localhost:${env.port}/api/health`)
    })
  } catch (err) {
    console.error('Failed to start server:', err.message)
    process.exit(1)
  }
}

start()
