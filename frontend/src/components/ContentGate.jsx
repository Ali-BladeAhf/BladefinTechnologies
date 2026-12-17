'use client'

/**
 * Previously blocked first paint until CMS content + services finished
 * (~7.7s blank shell). Nav/footer tolerate empty slices, so children
 * render immediately while Redux hydrates in the background.
 */
export default function ContentGate({ children }) {
  return children
}
