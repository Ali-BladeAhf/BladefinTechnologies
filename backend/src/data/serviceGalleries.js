/**
 * Shared gallery → CMS image URLs for service overview/delivery blocks.
 * Paths resolve from the Next public folder (`frontend/public`).
 */
export const SERVICE_GALLERIES = {
  d365: [
    {
      src: '/images/hero/d365-01.jpg',
      alt: 'Enterprise team collaborating on ERP delivery',
    },
    {
      src: '/images/hero/d365-02.jpg',
      alt: 'Operations analytics dashboard for finance and supply chain',
    },
  ],
  power: [
    {
      src: '/images/hero/power-01.jpg',
      alt: 'Analytics and data visualization for business apps',
    },
    {
      src: '/images/hero/power-02.jpg',
      alt: 'Product team designing connected apps and workflows',
    },
  ],
  cloud: [
    {
      src: '/images/hero/cloud-01.jpg',
      alt: 'Cloud infrastructure and modern platform operations',
    },
    {
      src: '/images/hero/cloud-02.jpg',
      alt: 'Engineers collaborating on cloud and AI delivery',
    },
  ],
}

export function imagesFromGallery(galleryKey, fallbackKey = 'd365') {
  const key = String(galleryKey || '').trim()
  const shots =
    SERVICE_GALLERIES[key] ||
    SERVICE_GALLERIES[fallbackKey] ||
    SERVICE_GALLERIES.d365
  return shots.map((shot) => ({ src: shot.src, alt: shot.alt }))
}

export function withSectionImages(section = {}, fallbackKey = 'd365') {
  const next = { ...(section || {}) }
  const existing = Array.isArray(next.images)
    ? next.images.filter((img) => img?.src)
    : []

  if (existing.length >= 2) {
    next.images = existing.slice(0, 2).map((img) => ({
      src: img.src || '',
      alt: img.alt || '',
    }))
    return next
  }

  const fromGallery = imagesFromGallery(next.gallery, fallbackKey)
  if (existing.length === 1) {
    next.images = [existing[0], fromGallery[1] || fromGallery[0]]
  } else {
    next.images = fromGallery
  }
  return next
}
