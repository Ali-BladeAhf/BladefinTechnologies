#!/usr/bin/env node
/**
 * Copy CMS collections into Docker mongo (host port MONGO_HOST_PORT, default 27018).
 *
 * Source (first available):
 *   1) MONGODB_URI_ATLAS
 *   2) MONGODB_URI_LOCAL (host local Mongo, usually 27017)
 *
 * Usage (from repo root or backend/):
 *   node backend/scripts/seed-docker-mongo.js
 *   MONGO_HOST_PORT=27018 node backend/scripts/seed-docker-mongo.js
 */
import { MongoClient } from 'mongodb'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const backendRoot = path.resolve(__dirname, '..')
const repoRoot = path.resolve(backendRoot, '..')

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return
  const text = fs.readFileSync(filePath, 'utf8')
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line || line.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq < 1) continue
    const key = line.slice(0, eq).trim()
    let val = line.slice(eq + 1).trim()
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1)
    }
    if (process.env[key] == null || process.env[key] === '') {
      process.env[key] = val
    }
  }
}

loadEnvFile(path.join(repoRoot, '.env.docker'))
loadEnvFile(path.join(backendRoot, '.env'))

const mongoHostPort = process.env.MONGO_HOST_PORT || '27018'
const destUri =
  process.env.DOCKER_MONGO_URI ||
  `mongodb://127.0.0.1:${mongoHostPort}/bladefin_cms`

const sourceUri =
  process.env.MONGODB_URI_ATLAS ||
  process.env.MONGODB_URI_LOCAL ||
  'mongodb://127.0.0.1:27017/bladefin_cms'

const SKIP = new Set(['system.indexes', 'system.profile', 'system.users'])

async function copyDatabase(source, dest) {
  const collections = await source.listCollections().toArray()
  let copied = 0
  for (const { name } of collections) {
    if (SKIP.has(name) || name.startsWith('system.')) continue
    const docs = await source.collection(name).find({}).toArray()
    await dest.collection(name).deleteMany({})
    if (docs.length) {
      await dest.collection(name).insertMany(docs, { ordered: false })
    }
    console.log(`  ✓ ${name} (${docs.length} docs)`)
    copied += 1
  }
  return copied
}

async function main() {
  console.log('Docker mongo seed')
  console.log(`  source: ${sourceUri.replace(/\/\/.*@/, '//***@')}`)
  console.log(`  dest:   ${destUri}`)

  const srcClient = new MongoClient(sourceUri)
  const dstClient = new MongoClient(destUri)

  try {
    await srcClient.connect()
    await dstClient.connect()
    const srcDb = srcClient.db()
    const dstDb = dstClient.db()
    const count = await copyDatabase(srcDb, dstDb)
    console.log(`Done. Copied ${count} collections.`)
  } finally {
    await srcClient.close().catch(() => {})
    await dstClient.close().catch(() => {})
  }
}

main().catch((err) => {
  console.error('Seed failed:', err.message)
  process.exit(1)
})
