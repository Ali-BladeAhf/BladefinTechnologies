/**
 * Upsert real site content into MongoDB.
 * Home page sections are stored in separate collections:
 *   home_meta, home_hero, home_who_we_are, home_why_choose_us,
 *   home_our_services, home_platforms, home_consultation
 * About page sections:
 *   about_meta, about_hero, about_why_trust, about_what_guides_us, about_our_culture
 * Industries page sections:
 *   industries_meta, industries_hero, industries_serve
 * Work page sections:
 *   work_meta, work_hero, work_intro, work_engagements, work_testimonials, work_cta
 * Contact page sections:
 *   contact_meta, contact_hero, contact_offices, contact_details
 * Careers page sections:
 *   careers_meta, careers_hero, careers_open_roles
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
import {
  getSectionModel as getAboutSectionModel,
  AboutMeta,
  ABOUT_SECTION_KEYS,
} from '../models/about/index.js'
import {
  getSectionModel as getIndustriesSectionModel,
  IndustriesMeta,
  INDUSTRIES_SECTION_KEYS,
} from '../models/industries/index.js'
import {
  getSectionModel as getWorkSectionModel,
  WorkMeta,
  WORK_SECTION_KEYS,
} from '../models/work/index.js'
import {
  getSectionModel as getContactSectionModel,
  ContactMeta,
  CONTACT_SECTION_KEYS,
} from '../models/contact/index.js'
import {
  getSectionModel as getCareersSectionModel,
  CareersMeta,
  CAREERS_SECTION_KEYS,
} from '../models/careers/index.js'
import Job from '../models/Job.js'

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

async function importAboutPage(about) {
  const order = Array.isArray(about.order) ? about.order : [...ABOUT_SECTION_KEYS]
  const sections = about.sections || {}

  await AboutMeta.findOneAndUpdate(
    { key: 'about' },
    {
      key: 'about',
      title: 'About Page',
      order,
      status: 'published',
    },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  )
  console.log('✓ collection:about_meta')

  for (const sectionKey of ABOUT_SECTION_KEYS) {
    const section = sections[sectionKey]
    if (!section) continue

    const Model = getAboutSectionModel(sectionKey)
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
    console.log(`✓ about section:${sectionKey}`)
  }

  const removed = await Content.findOneAndDelete({ key: 'about' })
  if (removed) {
    console.log('✓ removed legacy content:about')
  }
}

async function importIndustriesPage(industries) {
  const order = Array.isArray(industries.order)
    ? industries.order
    : [...INDUSTRIES_SECTION_KEYS]
  const sections = industries.sections || {}

  await IndustriesMeta.findOneAndUpdate(
    { key: 'industries' },
    {
      key: 'industries',
      title: 'Industries Page',
      order,
      status: 'published',
    },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  )
  console.log('✓ collection:industries_meta')

  for (const sectionKey of INDUSTRIES_SECTION_KEYS) {
    const section = sections[sectionKey]
    if (!section) continue

    const Model = getIndustriesSectionModel(sectionKey)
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
    console.log(`✓ industries section:${sectionKey}`)
  }

  const removed = await Content.findOneAndDelete({ key: 'industries' })
  if (removed) {
    console.log('✓ removed legacy content:industries')
  }
}

async function importWorkPage(work) {
  const order = Array.isArray(work.order) ? work.order : [...WORK_SECTION_KEYS]
  const sections = work.sections || {}

  await WorkMeta.findOneAndUpdate(
    { key: 'work' },
    {
      key: 'work',
      title: 'Work Page',
      order,
      status: 'published',
      seo: work.seo || {},
    },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  )
  console.log('✓ collection:work_meta')

  for (const sectionKey of WORK_SECTION_KEYS) {
    const section = sections[sectionKey]
    if (!section) continue

    const Model = getWorkSectionModel(sectionKey)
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
    console.log(`✓ work section:${sectionKey}`)
  }

  const removed = await Content.findOneAndDelete({ key: 'work' })
  if (removed) {
    console.log('✓ removed legacy content:work')
  }
}

async function importContactPage(contact) {
  const order = Array.isArray(contact.order)
    ? contact.order
    : [...CONTACT_SECTION_KEYS]
  const sections = contact.sections || {}

  await ContactMeta.findOneAndUpdate(
    { key: 'contact' },
    {
      key: 'contact',
      title: 'Contact Page',
      order,
      status: 'published',
    },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  )
  console.log('✓ collection:contact_meta')

  for (const sectionKey of CONTACT_SECTION_KEYS) {
    const section = sections[sectionKey]
    if (!section) continue

    const Model = getContactSectionModel(sectionKey)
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
    console.log(`✓ contact section:${sectionKey}`)
  }

  const details = sections.details
  if (details) {
    await upsertContent('location', 'Location & Contact', {
      address: details.address || '',
      mapsUrl: details.mapsUrl || '',
      email: details.email || '',
      phone: details.phone || '',
      phoneTel: details.phoneTel || '',
      delivery: details.delivery || '',
      meta: details.meta || '',
    })
  }
}

async function importCareersPage(careers) {
  const order = Array.isArray(careers.order)
    ? careers.order
    : [...CAREERS_SECTION_KEYS]
  const sections = careers.sections || {}

  await CareersMeta.findOneAndUpdate(
    { key: 'careers' },
    {
      key: 'careers',
      title: 'Careers Page',
      order,
      status: 'published',
    },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  )
  console.log('✓ collection:careers_meta')

  for (const sectionKey of CAREERS_SECTION_KEYS) {
    const section = sections[sectionKey]
    if (!section) continue

    const Model = getCareersSectionModel(sectionKey)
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
    console.log(`✓ careers section:${sectionKey}`)
  }

  await Content.deleteOne({ key: 'careers' })
  console.log('✓ removed legacy content:careers')
}

async function importJobs(jobs) {
  for (let i = 0; i < jobs.length; i++) {
    const j = jobs[i]
    await Job.findOneAndUpdate(
      { slug: j.slug },
      {
        title: j.title,
        slug: j.slug,
        department: j.department || '',
        location: j.location || '',
        employmentType: j.employmentType || 'full-time',
        description: j.description || j.text || '',
        text: j.text || j.description || '',
        logo: j.logo || '',
        experience: j.experience || '',
        vacancies: j.vacancies != null ? String(j.vacancies) : '',
        gender: j.gender || 'Open',
        requirements: j.requirements || [],
        offset: Boolean(j.offset),
        isOpen: j.isOpen !== false,
        order: j.order != null ? j.order : i,
      },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    )
  }
  console.log(`✓ jobs (${jobs.length})`)
}

async function importServices(services) {
  const { withSectionImages } = await import('../data/serviceGalleries.js')
  for (let i = 0; i < services.length; i++) {
    const s = services[i]
    const overview = withSectionImages(s.overview || {}, 'd365')
    const delivery = withSectionImages(s.delivery || {}, 'power')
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
        icon: s.icon || '',
        heroImage: s.heroImage || { src: '', alt: '' },
        panelImage: s.panelImage || '',
        signals: s.signals || [],
        overview,
        delivery,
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
  await importAboutPage(readJson('about.json'))
  await importIndustriesPage(readJson('industries.json'))
  await importWorkPage(readJson('work.json'))
  await importContactPage(readJson('contact.json'))
  await importCareersPage(readJson('careers.json'))
  await importJobs(readJson('jobs.json'))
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
