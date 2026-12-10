import { getCenter } from 'ol/extent'

import { MAX_FIT_ZOOM } from './constants'

export function selectFirstFeature(select, features) {
  if (!select || features.length === 0) return
  select.getFeatures().clear()
  select.getFeatures().push(features[0])
  select.dispatchEvent({ type: 'select', selected: [features[0]], deselected: [] })
}

export function selectCreatedFeature(select, feature) {
  if (!select) return
  Promise.resolve().then(() => {
    select.getFeatures().clear()
    select.getFeatures().push(feature)
    select.dispatchEvent({ type: 'select', selected: [feature], deselected: [] })
  })
}

export function clearSelectedFeature(select) {
  if (!select) return
  const deselected = [...select.getFeatures().getArray()]
  if (deselected.length === 0) return
  select.getFeatures().clear()
  select.dispatchEvent({ type: 'select', selected: [], deselected })
}

// A set zoom opens centered on the extent at that zoom; without one the view fits the extent.
export function fitViewToExtent(map, extent, duration, zoom) {
  const view = map.getView()
  if (zoom !== undefined) {
    view.cancelAnimations()
    view.setCenter(getCenter(extent))
    view.setZoom(zoom)
    return
  }
  view.fit(extent, {
    padding: [32, 32, 32, 32],
    maxZoom: MAX_FIT_ZOOM,
    duration
  })
}
