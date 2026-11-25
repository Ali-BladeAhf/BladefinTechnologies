/**
 * Upsert real site content into MongoDB.
 * Home page sections are stored in separate collections:
 *   home_meta, home_hero, home_who_we_are, home_why_choose_us,
 *   home_our_services, home_platforms, home_consultation
 *
 * Usage: npm run import:content
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { connectDB } from '../config/db.js'
import Content from '../models/Content.js'
import Service from '../models/Service.js'
import {
  getSectionModel,
  HomeMeta,
  HOME_SECTION_KEYS,
} from '../models/home/index.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dataDir = path.resolve(__dirname, '../../data')

function readJson(name) {
  return JSON.parse(fs.readFileSync(path.join(dataDir, name), 'utf8'))
}

async function upsertContent(key, title, data) {
  await Content.findOneAndUpdate(
    { key },
    { key, title, data, status: 'published' },
    { upsert: true, new: true, runValidators: true }
  )
  console.log(`✓ content:${key}`)
}

async function importHomePage(home) {
  const order = Array.isArray(home.order) ? home.order : [...HOME_SECTION_KEYS]
  const sections = home.sections || {}

  await HomeMeta.findOneAndUpdate(
    { key: 'home' },
    {
      key: 'home',
      title: 'Home Page',
      order,
      status: 'published',
    },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  )
  console.log('✓ collection:home_meta')

  for (const sectionKey of HOME_SECTION_KEYS) {
    const section = sections[sectionKey]
    if (!section) continue

    const Model = getSectionModel(sectionKey)
    const { id, label, enabled, ...rest } = section
    await Model.findOneAndUpdate(
      { sectionKey },
      {
        sectionKey,
        label: label || sectionKey,
        enabled: enabled !== false,
        status: 'published',
        content: {
          ...rest,
          id: sectionKey,
          label: label || sectionKey,
          enabled: enabled !== false,
        },
      },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    )
    console.log(`✓ home section:${sectionKey}`)
  }

  // Remove legacy nested home blob from contents
  const removed = await Content.findOneAndDelete({ key: 'home' })
  if (removed) {
    console.log('✓ removed legacy content:home')
  }
}

async function importServices(services) {
  for (let i = 0; i < services.length; i++) {
    const s = services[i]
    await Service.findOneAndUpdate(
      { slug: s.slug },
      {
        title: s.title,
        slug: s.slug,
        eyebrow: s.eyebrow,
        titleInk: s.titleInk,
        titleAccent: s.titleAccent,
        summary: s.summary,
        text: s.text,
        ctaLabel: s.ctaLabel,
        path: s.path || `/services/${s.slug}`,
        logo: s.logo,
        panelImage: s.panelImage || '',
        signals: s.signals || [],
        overview: s.overview || {},
        delivery: s.delivery || {},
        approach: s.approach || {},
        order: i,
        status: 'published',
        legacyId: s.id,
      },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    )
  }
  console.log(`✓ services (${services.length})`)
}

async function main() {
  await connectDB()

  await upsertContent('location', 'Location & Contact', readJson('location.json'))
  await importHomePage(readJson('home.json'))
  await upsertContent('work', 'Work Page', readJson('work.json'))
  await upsertContent('careers', 'Careers / Open Roles', readJson('careers.json'))
  await upsertContent('legal-faq', 'FAQ', readJson('legal-faq.json'))
  await upsertContent('legal-privacy', 'Privacy Policy', readJson('legal-privacy.json'))
  await upsertContent('legal-terms', 'Terms of Service', readJson('legal-terms.json'))
  await upsertContent('legal-cookies', 'Cookie Policy', readJson('legal-cookies.json'))

  await importServices(readJson('services.json'))

  console.log('\nReal site content imported into MongoDB.')
  process.exit(0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
