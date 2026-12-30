import mongoose from 'mongoose'
import env from './env.js'

/** Secondary Atlas connection when MONGO_TARGET=both */
let atlasConnection = null

const globalCache = globalThis
if (!globalCache.__bladefinMongo) {
  globalCache.__bladefinMongo = { promise: null }
}

export function getAtlasConnection() {
  return atlasConnection
}

const connectOptions = {
  maxPoolSize: process.env.VERCEL ? 5 : 10,
  // Keep a failed Atlas handshake short enough for Vercel + browser timeouts.
  serverSelectionTimeoutMS: process.env.VERCEL ? 8_000 : 15_000,
  connectTimeoutMS: process.env.VERCEL ? 8_000 : 15_000,
  socketTimeoutMS: 20_000,
  // Node's dual-stack lookup can hit Atlas over IPv6, which many Atlas IP
  // access lists do not include. Force IPv4 so Vercel egress matches whitelist.
  family: 4,
}

async function connectWithRetry(uri) {
  let lastError
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      await mongoose.connect(uri, connectOptions)
      return
    } catch (err) {
      lastError = err
      console.error(`MongoDB connect attempt ${attempt} failed: ${err.message}`)
      try {
        await mongoose.disconnect()
      } catch {
        /* ignore */
      }
      if (attempt < 3) {
        await new Promise((resolve) => setTimeout(resolve, 400 * attempt))
      }
    }
  }
  throw lastError
}

async function connectInternal() {
  mongoose.set('strictQuery', true)

  const target = env.mongoTarget

  if (target === 'both') {
    if (!env.mongoUriAtlas) {
      throw new Error('MONGO_TARGET=both requires MONGODB_URI_ATLAS')
    }

    // Primary (API / models) → local
    await connectWithRetry(env.mongoUriLocal)
    console.log(
      `MongoDB connected [local/primary] db=${mongoose.connection.name} host=${mongoose.connection.host}`
    )

    // Secondary → Atlas (kept open). Non-fatal so local API still boots
    // when Atlas DNS/network blips (querySrv ECONNREFUSED, etc.).
    try {
      atlasConnection = await mongoose
        .createConnection(env.mongoUriAtlas, connectOptions)
        .asPromise()
      console.log(
        `MongoDB connected [atlas/secondary] db=${atlasConnection.name} host=${atlasConnection.host || 'atlas-srv'}`
      )
      console.log('Both Local + Atlas databases are connected.')
    } catch (atlasErr) {
      atlasConnection = null
      console.warn(
        `Atlas secondary unavailable (local still running): ${atlasErr.message}`
      )
    }
    return
  }

  if (target === 'atlas') {
    if (!env.mongoUriAtlas) {
      throw new Error('MONGO_TARGET=atlas but MONGODB_URI_ATLAS is empty')
    }
    await connectWithRetry(env.mongoUriAtlas)
    console.log(
      `MongoDB connected [atlas] db=${mongoose.connection.name} host=${mongoose.connection.host || 'atlas-srv'}`
    )
    return
  }

  // local only
  await connectWithRetry(env.mongoUriLocal)
  console.log(
    `MongoDB connected [local] db=${mongoose.connection.name} host=${mongoose.connection.host}`
  )
}

export async function connectDB() {
  if (mongoose.connection.readyState === 1) return

  if (!globalCache.__bladefinMongo.promise) {
    globalCache.__bladefinMongo.promise = connectInternal().catch((err) => {
      globalCache.__bladefinMongo.promise = null
      throw err
    })
  }

  return globalCache.__bladefinMongo.promise
}
