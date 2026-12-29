import { DEFAULT_VIEW_PROJECTION } from './constants'

export const CODE_VIEW_DEFAULTS = { projection: DEFAULT_VIEW_PROJECTION }

// The view settings a subject carries: its GeoJSON `view`, with the box from its GeoJSON `bbox`.
export function subjectViewTier (geoJSON) {
  return { ...geoJSON?.view, bbox: geoJSON?.bbox }
}

// View settings inherit, lowest first: default < workflow < subject. Each overrides only the settings it names.
export default function resolveViewConfig (...tiers) {
  const resolved = {}
  tiers.forEach((tier) => {
    Object.entries(tier ?? {}).forEach(([key, value]) => {
      if (value !== undefined && value !== null) resolved[key] = value
    })
  })
  return resolved
}
