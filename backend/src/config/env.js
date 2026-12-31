import dotenv from 'dotenv'

dotenv.config()

const mongoTarget = (process.env.MONGO_TARGET || 'atlas').toLowerCase()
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

function readSecret(value) {
  const trimmed = String(value || '').trim()
  // Gmail App Passwords are shown as four groups of four and may be pasted
  // with those display spaces. Other mailbox passwords can contain spaces.
  if (/^[A-Za-z0-9]{4}(?:\s+[A-Za-z0-9]{4}){3}$/.test(trimmed)) {
    return trimmed.replace(/\s+/g, '')
  }
  return trimmed
}

function readAddress(value) {
  return String(value || '').trim()
}

const smtpPort = Number(process.env.SMTP_PORT) || 587

function looksLikeGmail(value = '') {
  const text = String(value || '').toLowerCase()
  return (
    text.includes('gmail') ||
    text.includes('google') ||
    text.endsWith('@bladefintechnologies.com')
  )
}

function looksLikeMicrosoft(value = '') {
  const text = String(value || '').toLowerCase()
  return (
    text.includes('outlook') ||
    text.includes('office365') ||
    text.includes('microsoft') ||
    text.includes('hotmail') ||
    text.includes('live.com')
  )
}

/**
 * Resolve IMAP host even when only MAILBOX_PROVIDER / mailbox address / SMTP_USER
 * are set (e.g. when SMTP_HOST was omitted).
 */
function resolveImapHost() {
  const explicit = String(process.env.IMAP_HOST || '').trim()
  if (explicit) return explicit

  const provider = String(process.env.MAILBOX_PROVIDER || '').trim().toLowerCase()
  if (provider === 'gmail' || provider === 'google') return 'imap.gmail.com'
  if (
    provider === 'microsoft' ||
    provider === 'outlook' ||
    provider === 'office365' ||
    provider === 'o365'
  ) {
    return 'outlook.office365.com'
  }

  const smtpHost = String(process.env.SMTP_HOST || '').trim().toLowerCase()
  if (smtpHost.includes('gmail') || smtpHost.includes('google')) {
    return 'imap.gmail.com'
  }
  if (
    smtpHost.includes('outlook') ||
    smtpHost.includes('office365') ||
    smtpHost.includes('microsoft')
  ) {
    return 'outlook.office365.com'
  }
  if (smtpHost) {
    return smtpHost.replace(/^smtp\./i, 'imap.')
  }

  const mailboxHints = [
    process.env.MAILBOX_ADDRESS,
    process.env.IMAP_USER,
    process.env.SMTP_USER,
  ]
    .filter(Boolean)
    .join(' ')

  if (looksLikeGmail(mailboxHints)) return 'imap.gmail.com'
  if (looksLikeMicrosoft(mailboxHints)) return 'outlook.office365.com'

  return ''
}

function resolveSmtpHost() {
  const explicit = String(process.env.SMTP_HOST || '').trim()
  if (explicit) return explicit

  const provider = String(process.env.MAILBOX_PROVIDER || '').trim().toLowerCase()
  if (provider === 'gmail' || provider === 'google') return 'smtp.gmail.com'
  if (
    provider === 'microsoft' ||
    provider === 'outlook' ||
    provider === 'office365' ||
    provider === 'o365'
  ) {
    return 'smtp.office365.com'
  }

  const hints = [
    process.env.MAILBOX_ADDRESS,
    process.env.SMTP_USER,
    process.env.IMAP_USER,
  ]
    .filter(Boolean)
    .join(' ')

  if (looksLikeGmail(hints)) return 'smtp.gmail.com'
  if (looksLikeMicrosoft(hints)) return 'smtp.office365.com'
  return ''
}

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoTarget,
  mongoUri: resolveMongoUri(),
  mongoUriLocal: localUri,
  mongoUriAtlas: atlasUri,
  jwtSecret: process.env.JWT_SECRET || 'dev-only-change-me',
  // Access JWT: 15 minutes. Refresh JWT: 7 days.
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '15m',
  jwtRefreshSecret:
    process.env.JWT_REFRESH_SECRET ||
    process.env.JWT_SECRET ||
    'dev-only-change-me',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  session: {
    idleTimeoutMs: Number(process.env.CMS_IDLE_TIMEOUT_MS) || 15 * 60 * 1000,
    absoluteTimeoutMs:
      Number(process.env.CMS_ABSOLUTE_TIMEOUT_MS) || 8 * 60 * 60 * 1000,
    warningMs: Number(process.env.CMS_SESSION_WARNING_MS) || 2 * 60 * 1000,
    reauthWindowMs:
      Number(process.env.CMS_REAUTH_WINDOW_MS) || 5 * 60 * 1000,
  },
  clientUrl: process.env.CLIENT_URL || 'http://localhost:3000',
  clientUrls: String(process.env.CLIENT_URLS || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean),
  uploadDir: process.env.UPLOAD_DIR || 'uploads',
  storageDriver: String(process.env.STORAGE_DRIVER || '').toLowerCase(),
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    folder: process.env.CLOUDINARY_FOLDER || 'bladefin',
  },
  maxFileSizeMb: Number(process.env.MAX_FILE_SIZE_MB) || 10,
  cmsApiKey: process.env.CMS_API_KEY || 'bladefin-cms-dev-key',
  rateLimit: {
    windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
    globalMax: Number(process.env.RATE_LIMIT_GLOBAL_MAX) || 600,
    authWindowMs: Number(process.env.RATE_LIMIT_AUTH_WINDOW_MS) || 15 * 60 * 1000,
    authMax: Number(process.env.RATE_LIMIT_AUTH_MAX) || 25,
    formWindowMs: Number(process.env.RATE_LIMIT_FORM_WINDOW_MS) || 60 * 60 * 1000,
    formMax: Number(process.env.RATE_LIMIT_FORM_MAX) || 20,
    heavyMax: Number(process.env.RATE_LIMIT_HEAVY_MAX) || 20,
  },
  lockout: {
    maxAttempts: Number(process.env.AUTH_LOCKOUT_MAX_ATTEMPTS) || 5,
    lockMs: Number(process.env.AUTH_LOCKOUT_MS) || 15 * 60 * 1000,
  },
  requestTimeoutMs: Number(process.env.REQUEST_TIMEOUT_MS) || 30_000,
  smtp: {
    host: resolveSmtpHost(),
    port: smtpPort,
    // 465 = implicit SSL; 587 = STARTTLS (secure:false)
    secure:
      process.env.SMTP_SECURE != null
        ? String(process.env.SMTP_SECURE).toLowerCase() === 'true'
        : smtpPort === 465,
    user: readAddress(process.env.SMTP_USER),
    pass: readSecret(process.env.SMTP_PASS),
    from: readAddress(process.env.SMTP_FROM || process.env.SMTP_USER),
    fromName: readAddress(process.env.SMTP_FROM_NAME) || 'Bladefin Technologies',
    to: readAddress(process.env.SMTP_TO || process.env.SMTP_USER),
  },
  mailbox: {
    provider: process.env.MAILBOX_PROVIDER || '',
    address:
      readAddress(process.env.MAILBOX_ADDRESS) ||
      readAddress(process.env.SMTP_USER) ||
      'hr@bladefintechnologies.com',
    owner: readAddress(process.env.MAILBOX_OWNER) || 'HR',
    imap: {
      host: resolveImapHost(),
      port: Number(process.env.IMAP_PORT) || 993,
      secure:
        process.env.IMAP_SECURE != null
          ? String(process.env.IMAP_SECURE).toLowerCase() === 'true'
          : true,
      user: readAddress(process.env.IMAP_USER || process.env.SMTP_USER),
      pass: readSecret(process.env.IMAP_PASS || process.env.SMTP_PASS),
    },
  },
}

export default env
