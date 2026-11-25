// Mercator projection calibrated to the solid world-map silhouette (1010×666).
export const WORLD_WIDTH = 1010
export const WORLD_HEIGHT = 666

const R = 159.5
const Y0 = 460
const LON0 = -170

export function projectToWorld(lat, lon) {
  const x = ((lon - LON0) / 360) * WORLD_WIDTH
  const y = Y0 - R * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))
  return { x, y }
}
