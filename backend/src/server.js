import app from './app.js'
import env from './config/env.js'
import { ensureReady } from './boot.js'

async function start() {
  try {
    await ensureReady()
    const server = app.listen(env.port, () => {
      console.log(`CMS API listening on http://localhost:${env.port}`)
      console.log(`Health check: http://localhost:${env.port}/api/health`)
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

if (!process.env.VERCEL) {
  start()
}

export default app
