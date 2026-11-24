import { DEFAULT_VIEW_PROJECTION } from './constants'

export const CODE_VIEW_DEFAULTS = { projection: DEFAULT_VIEW_PROJECTION }

export function subjectViewTier(geoJSON) {
  return { ...geoJSON?.view, bbox: geoJSON?.bbox }
}

// Tiers run lowest to highest priority; a tier only overrides the keys it names.
export default function resolveViewConfig(...tiers) {
  const resolved = {}
  tiers.forEach((tier) => {
    Object.entries(tier ?? {}).forEach(([key, value]) => {
      if (value !== undefined && value !== null) resolved[key] = value
    })
  })
  return resolved
}
