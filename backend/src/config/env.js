import dotenv from 'dotenv'

dotenv.config()

const mongoTarget = (process.env.MONGO_TARGET || 'both').toLowerCase()
const localUri =
  process.env.MONGODB_URI_LOCAL || 'mongodb://127.0.0.1:27017/bladefin_cms'
const atlasUri = process.env.MONGODB_URI_ATLAS || ''

function resolveMongoUri() {
  // Legacy single-URI support
  if (process.env.MONGODB_URI && !process.env.MONGO_TARGET) {
    return process.env.MONGODB_URI
  }

  if (mongoTarget === 'atlas') {
    if (!atlasUri) {
      throw new Error('MONGO_TARGET=atlas but MONGODB_URI_ATLAS is empty')
    }
    return atlasUri
  }

  // local | both → API uses local as primary
  return localUri
}

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoTarget,
  mongoUri: resolveMongoUri(),
  mongoUriLocal: localUri,
  mongoUriAtlas: atlasUri,
  jwtSecret: process.env.JWT_SECRET || 'dev-only-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:3000',
  uploadDir: process.env.UPLOAD_DIR || 'uploads',
  maxFileSizeMb: Number(process.env.MAX_FILE_SIZE_MB) || 10,
  cmsApiKey: process.env.CMS_API_KEY || 'bladefin-cms-dev-key',
}

export default env
