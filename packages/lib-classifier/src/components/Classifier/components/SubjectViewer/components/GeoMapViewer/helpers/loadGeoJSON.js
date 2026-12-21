import GeoJSON from 'ol/format/GeoJSON'
import { transformExtent } from 'ol/proj'

import { geoJSONOptions, ZOOM_ANIMATION_DURATION_MS } from './constants'
import constrainMapToExtent from './extentConstraint'
import { fitViewToExtent, selectFirstFeature } from './mapSelection'

const OL_MIN_ZOOM = 0
const OL_MAX_ZOOM = 28

function getSubjectExtent(bbox, { dataProjection, featureProjection }) {
  if (!Array.isArray(bbox) || bbox.length !== 4) return null
  return transformExtent(bbox, dataProjection, featureProjection)
}

function getPixelExtent(view) {
  const projection = view.getProjection()
  return projection.getUnits() === 'pixels' ? projection.getExtent() : null
}

function applyViewLimits(view, { minZoom = OL_MIN_ZOOM, maxZoom = OL_MAX_ZOOM, rotation = 0 }) {
  view.setMinZoom(minZoom)
  view.setMaxZoom(maxZoom)
  view.setRotation((rotation * Math.PI) / 180)
}

// Returns the bbox extent the view is constrained to, or null when no bbox is set.
export default function loadGeoJSON({
  map,
  source,
  select,
  measure,
  data,
  autoSelect = true,
  viewConfig = { bbox: data?.bbox }
}) {
  if (!map || !source) return null
  measure?.clear?.()
  source.clear()

  const options = geoJSONOptions(map)
  const features = data ? new GeoJSON().readFeatures(data, options) : []
  source.addFeatures(features)

  applyViewLimits(map.getView(), viewConfig)
  const subjectExtent = getSubjectExtent(viewConfig.bbox, options)
  const viewExtent = subjectExtent || (features.length ? source.getExtent() : null) || getPixelExtent(map.getView())
  if (subjectExtent) constrainMapToExtent(map, subjectExtent, viewConfig)
  if (viewExtent) {
    fitViewToExtent(map, viewExtent, ZOOM_ANIMATION_DURATION_MS, viewConfig.zoom)
  } else if (viewConfig.zoom !== undefined) {
    map.getView().setZoom(viewConfig.zoom)
  }
  if (autoSelect) selectFirstFeature(select, features)
  return subjectExtent
}
