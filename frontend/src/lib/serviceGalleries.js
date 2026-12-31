/**
 * Fallback gallery shots for service overview/delivery blocks.
 * Used when the API returns a gallery key without image URLs.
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
