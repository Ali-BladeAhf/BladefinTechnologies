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

const smtpPort = Number(process.env.SMTP_PORT) || 587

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
  clientUrls: String(process.env.CLIENT_URLS || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean),
  uploadDir: process.env.UPLOAD_DIR || 'uploads',
  maxFileSizeMb: Number(process.env.MAX_FILE_SIZE_MB) || 10,
  cmsApiKey: process.env.CMS_API_KEY || 'bladefin-cms-dev-key',
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: smtpPort,
    // 465 = implicit SSL; 587 = STARTTLS (secure:false)
    secure:
      process.env.SMTP_SECURE != null
        ? String(process.env.SMTP_SECURE).toLowerCase() === 'true'
        : smtpPort === 465,
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || process.env.SMTP_USER || '',
    fromName: process.env.SMTP_FROM_NAME || 'Bladefin Technologies',
    to: process.env.SMTP_TO || process.env.SMTP_USER || '',
  },
}

export default env
