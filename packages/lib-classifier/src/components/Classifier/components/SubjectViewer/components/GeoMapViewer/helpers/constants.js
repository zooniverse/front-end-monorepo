export const ZOOM_ANIMATION_DURATION_MS = 250
// Fit small subjects close enough to annotate, without outrunning aerial imagery.
// Temporarily resetting MAX_FIT_ZOOM to 12 for NfN launch, with intent to set to 19 for detailed views like with Beaver Dams project
export const MAX_FIT_ZOOM = 12
export const SUBJECT_OUTLINE_COLOR = 'rgba(255, 255, 255, 0.9)'
export const SUBJECT_OUTLINE_WIDTH = 2
export const POINTER_MOVE_HIT_CHECK_INTERVAL_MS = 80
export const POINTER_MOVE_HIT_CHECK_MIN_DELTA_PIXELS = 4
export const TILE_STATUS_DELAY_MS = 750
// Uncached WMS tiles can take many seconds; past this a hung request only blocks the tile queue.
export const TILE_LOAD_TIMEOUT_MS = 60000

export const DEFAULT_DATA_PROJECTION = 'EPSG:4326'
export const DEFAULT_VIEW_PROJECTION = 'EPSG:3857'

export function geoJSONOptions (map) {
  return {
    dataProjection: DEFAULT_DATA_PROJECTION,
    featureProjection: map?.getView().getProjection() ?? DEFAULT_VIEW_PROJECTION
  }
}

export const UNIT_OPTION_TO_SCALE_LINE_UNITS = {
  meters: 'metric',
  kilometers: 'metric',
  feet: 'imperial',
  miles: 'imperial',
  'nautical miles': 'nautical'
}
