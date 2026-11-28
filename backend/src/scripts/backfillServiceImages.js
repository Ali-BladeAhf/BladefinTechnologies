/**
 * Backfill overview/delivery.images on existing Service docs from gallery keys
 * (same public URLs previously hardcoded in the frontend).
 *
 * Usage: node src/scripts/backfillServiceImages.js
 */
import { connectDB } from '../config/db.js'
import Service from '../models/Service.js'
import { withSectionImages } from '../data/serviceGalleries.js'

async function main() {
  await connectDB()
  const services = await Service.find({})
  let updated = 0

  for (const service of services) {
    const overview = withSectionImages(service.overview || {}, 'd365')
    const delivery = withSectionImages(service.delivery || {}, 'power')
    const before = JSON.stringify({
      overview: service.overview?.images,
      delivery: service.delivery?.images,
    })
    const after = JSON.stringify({
      overview: overview.images,
      delivery: delivery.images,
    })
    if (before === after) continue

    service.overview = overview
    service.delivery = delivery
    service.markModified('overview')
    service.markModified('delivery')
    await service.save()
    updated += 1
    console.log(`✓ ${service.slug}`)
  }

  console.log(`Updated ${updated} of ${services.length} services.`)
  process.exit(0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
