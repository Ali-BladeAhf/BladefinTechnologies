/**
 * Staggered “stairs” menu glyph — shared by public navbar and CMS header.
 */
export default function StairsIcon({ size = 16, className }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect x="8" y="5" width="12" height="2.4" rx="1.2" fill="currentColor" />
      <rect x="6" y="10.8" width="12" height="2.4" rx="1.2" fill="currentColor" />
      <rect x="4" y="16.6" width="12" height="2.4" rx="1.2" fill="currentColor" />
    </svg>
  )
}
