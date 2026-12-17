import app from './app.js'
import { connectDB } from './config/db.js'
import env from './config/env.js'
import { ensureRbacSeed } from './scripts/seedRbac.js'
import {
  upgradeStoredNotificationEmails,
  warmMailer,
} from './services/mailer.js'

async function start() {
  try {
    await connectDB()
    // Idempotent — keeps Administrator role + SMTP admin present after API redeploys.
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
    const server = app.listen(env.port, () => {
      console.log(`CMS API listening on http://localhost:${env.port}`)
      console.log(`Health check: http://localhost:${env.port}/api/health`)
      // Warm Gmail SMTP pool so the first staff invite is not cold-start slow.
      void warmMailer()
    })

    // Harden against Slowloris / hung connections (DoS).
    server.headersTimeout = 40_000
    server.requestTimeout = env.requestTimeoutMs + 5_000
    server.keepAliveTimeout = 65_000
    server.timeout = env.requestTimeoutMs + 10_000
  } catch (err) {
    console.error('Failed to start server:', err.message)
    process.exit(1)
  }
}

start()
