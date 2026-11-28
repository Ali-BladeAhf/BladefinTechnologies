import mongoose from 'mongoose'
import env from './env.js'

/** Secondary Atlas connection when MONGO_TARGET=both */
let atlasConnection = null

export function getAtlasConnection() {
  return atlasConnection
}

export async function connectDB() {
  mongoose.set('strictQuery', true)

  const target = env.mongoTarget

  if (target === 'both') {
    if (!env.mongoUriAtlas) {
      throw new Error('MONGO_TARGET=both requires MONGODB_URI_ATLAS')
    }

    // Primary (API / models) → local
    await mongoose.connect(env.mongoUriLocal)
    console.log(
      `MongoDB connected [local/primary] db=${mongoose.connection.name} host=${mongoose.connection.host}`
    )

    // Secondary → Atlas (kept open). Non-fatal so local API still boots
    // when Atlas DNS/network blips (querySrv ECONNREFUSED, etc.).
    try {
      atlasConnection = await mongoose
        .createConnection(env.mongoUriAtlas)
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
    await mongoose.connect(env.mongoUriAtlas)
    console.log(
      `MongoDB connected [atlas] db=${mongoose.connection.name} host=${mongoose.connection.host || 'atlas-srv'}`
    )
    return
  }

  // local only
  await mongoose.connect(env.mongoUriLocal)
  console.log(
    `MongoDB connected [local] db=${mongoose.connection.name} host=${mongoose.connection.host}`
  )
}
