import app from './app.js'
import { connectDB } from './config/db.js'
import env from './config/env.js'
import { ensureRbacSeed } from './scripts/seedRbac.js'

async function start() {
  try {
    await connectDB()
    // Idempotent — keeps roles + demo quick-fill staff present after Railway redeploys.
    try {
      await ensureRbacSeed()
    } catch (seedErr) {
      console.error('RBAC ensure failed (API will still start):', seedErr.message)
    }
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
