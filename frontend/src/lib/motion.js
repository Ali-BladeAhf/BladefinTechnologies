/** Same easing used by Lenis smooth scroll — reuse for GSAP timelines. */
export const lenisEase = (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t))

export const LENIS_DURATION = 1.2
