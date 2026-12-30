import { connectDB } from './config/db.js'
import env from './config/env.js'
import { ensureRbacSeed } from './scripts/seedRbac.js'
import {
  upgradeStoredNotificationEmails,
  warmMailer,
} from './services/mailer.js'

let readyPromise = null
const globalCache = globalThis
if (!globalCache.__bladefinBoot) {
  globalCache.__bladefinBoot = { seeded: false }
}

function assertProductionSecrets() {
  if (env.nodeEnv !== 'production' && !process.env.VERCEL) return

  const weak = new Set(['', 'dev-only-change-me', 'change-me-to-a-long-random-string'])
  if (weak.has(String(env.jwtSecret || ''))) {
    throw new Error('JWT_SECRET must be set to a strong unique value in production')
  }
  if (weak.has(String(env.jwtRefreshSecret || ''))) {
    throw new Error('JWT_REFRESH_SECRET must be set to a strong unique value in production')
  }
}

export async function ensureReady() {
  if (!readyPromise) {
    readyPromise = (async () => {
      assertProductionSecrets()
      await connectDB()

      if (!globalCache.__bladefinBoot.seeded) {
        try {
          await ensureRbacSeed()
          globalCache.__bladefinBoot.seeded = true
        } catch (seedErr) {
          console.error('RBAC ensure failed (API will still start):', seedErr.message)
        }
      }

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

      void warmMailer()
    })().catch((err) => {
      readyPromise = null
      throw err
    })
  }

  return readyPromise
}
