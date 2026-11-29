/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Required for lean production Docker images
  output: 'standalone',
  // Hide the Next.js “N” dev indicator (bottom-left) during local development
  devIndicators: false,
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'api.iconify.design' },
      { protocol: 'https', hostname: 'bladefin-api-production.up.railway.app' },
    ],
  },
}

export default nextConfig
