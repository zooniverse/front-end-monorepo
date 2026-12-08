import { primaryAction } from 'ol/events/condition'
import { unByKey } from 'ol/Observable'
import Draw from 'ol/interaction/Draw'
import { createEditingStyle } from 'ol/style/Style'

import { isWithinSubjectExtent } from './extentConstraint'
import { getPathGeometryType, isPathFeature, isPathTool } from './pathFeatures'
import { selectCreatedFeature } from './mapSelection'
import stampCreatedFeature from './stampCreatedFeature'

export const FEATURE_HIT_TOLERANCE_PX = 8

const DEFAULT_DRAW_STYLES = createEditingStyle()

export function buildSketchStyleFn({ map, featuresLayer, getIsDrawing }) {
  return function suppressSketchPointOverFeature(feature) {
    const geometry = feature?.getGeometry?.()
    const geometryType = geometry?.getType?.()
    if (!geometryType) return DEFAULT_DRAW_STYLES.Point
    if (geometryType === 'Point') {
      const coord = geometry.getCoordinates?.()
      if (coord && !isWithinSubjectExtent(map, coord)) return null
      if (!getIsDrawing() && featuresLayer && coord) {
        const pixel = map.getPixelFromCoordinate(coord)
        if (pixel && map.hasFeatureAtPixel(pixel, {
          layerFilter: (layer) => layer === featuresLayer,
          hitTolerance: FEATURE_HIT_TOLERANCE_PX
        })) {
          return null
        }
      }
    }
    return DEFAULT_DRAW_STYLES[geometryType]
  }
}

function countPathFeaturesForTool(source, toolIndex, geometryType) {
  return source.getFeatures().filter((feature) => {
    if (!isPathFeature(feature) || feature.getGeometry().getType() !== geometryType) return false
    if (typeof toolIndex !== 'number') return true
    return feature.get?.('toolIndex') === toolIndex
  }).length
}

function createGeoLineStringInteraction({
  map,
  source,
  featuresLayer,
  geoDrawingTask,
  selectInteraction
}) {
  let isDrawing = false

  const activeTool = geoDrawingTask?.activeTool
  const activeToolIndex = geoDrawingTask?.activeToolIndex
  // The line tool draws an open line and the polygon tool a closed area; everything else here is shared.
  const isPath = isPathTool(activeTool?.type)
  const geometryType = getPathGeometryType(activeTool?.type) ?? 'LineString'
  // Dragging sets a freehand path's points, so the points-per-path bounds do not apply.
  const freehand = isPath && !!activeTool.freehand
  const minPoints = isPath && !freehand ? activeTool.min_vertices : undefined
  const maxPoints = isPath && !freehand ? activeTool.max_vertices : undefined
  const featureCountMax = isPath ? activeTool.max : undefined
  const effectiveMin = typeof minPoints === 'number' ? minPoints : (geometryType === 'Polygon' ? 3 : 2)

  function isDuplicateVertexClick(event) {
    const sketch = draw.getOverlay().getSource().getFeatures()
      .find(f => f.getGeometry()?.getType() === 'LineString')
    if (!sketch) return false
    const fixed = sketch.getGeometry().getCoordinates().slice(0, -1)
    if (fixed.length >= effectiveMin) return false
    return fixed.some(coord => {
      const p = map.getPixelFromCoordinate(coord)
      return p && Math.hypot(p[0] - event.pixel[0], p[1] - event.pixel[1]) <= FEATURE_HIT_TOLERANCE_PX
    })
  }

  // A new line starts with the main button, inside the subject, and not on a line already drawn.
  function canStartAt(event) {
    if (!primaryAction(event)) return false
    if (!isWithinSubjectExtent(map, event.coordinate)) return false
    if (!featuresLayer) return true
    return !map.hasFeatureAtPixel(event.pixel, {
      layerFilter: (layer) => layer === featuresLayer,
      hitTolerance: FEATURE_HIT_TOLERANCE_PX
    })
  }

  const draw = new Draw({
    source,
    type: geometryType,
    condition: (event) => {
      if (isDrawing) return primaryAction(event) && isWithinSubjectExtent(map, event.coordinate) && !isDuplicateVertexClick(event)
      return canStartAt(event)
    },
    // OL skips `condition` in freehand mode, so the same start rules go here; once drawing, the drag carries on.
    freehandCondition: event => freehand && (isDrawing || canStartAt(event)),
    style: buildSketchStyleFn({ map, featuresLayer, getIsDrawing: () => isDrawing }),
    ...(typeof minPoints === 'number' ? { minPoints } : {}),
    ...(typeof maxPoints === 'number' ? { maxPoints } : {})
  })

  map.addInteraction(draw)
  draw.setActive(false)

  // Remember the caller's desired active state so cap-recovery (delete) can re-enable Draw.
  let lastRequestedActive = false

  function syncActive() {
    const target = lastRequestedActive && !isCapped()
    if (draw.getActive() !== target) draw.setActive(target)
  }

  const sourceAddKey = source.on('addfeature', syncActive)
  const sourceRemoveKey = source.on('removefeature', syncActive)

  let startLayerIndex = null

  const drawStartKey = draw.on('drawstart', function handleDrawStart() {
    isDrawing = true
    startLayerIndex = geoDrawingTask?.mapContext?.activeLayerIndex ?? null
  })

  const drawEndKey = draw.on('drawend', function handleDrawEnd(event) {
    isDrawing = false
    const layerIndex = startLayerIndex
    startLayerIndex = null

    const feature = event.feature
    if (!feature) return

    stampCreatedFeature(feature, { activeToolIndex, geoDrawingTask, layerIndex })
    selectCreatedFeature(selectInteraction, feature)

    // drawend fires before source.addFeature, so include the in-flight feature.
    if (typeof featureCountMax === 'number' && countPathFeaturesForTool(source, activeToolIndex, geometryType) + 1 >= featureCountMax) {
      draw.setActive(false)
    }
  })

  const drawAbortKey = draw.on('drawabort', function handleDrawAbort() {
    isDrawing = false
    startLayerIndex = null
  })

  function isCapped() {
    return typeof featureCountMax === 'number' && countPathFeaturesForTool(source, activeToolIndex, geometryType) >= featureCountMax
  }

  return {
    isDrawing() {
      return isDrawing
    },
    isCapped,
    abortDrawing() {
      draw.abortDrawing?.()
      isDrawing = false
    },
    setActive(active) {
      lastRequestedActive = active
      syncActive()
      if (!active) isDrawing = false
    },
    destroy() {
      if (drawStartKey) unByKey(drawStartKey)
      if (drawEndKey) unByKey(drawEndKey)
      if (drawAbortKey) unByKey(drawAbortKey)
      if (sourceAddKey) unByKey(sourceAddKey)
      if (sourceRemoveKey) unByKey(sourceRemoveKey)
      draw.setActive(false)
      isDrawing = false
      map.removeInteraction(draw)
    }
  }
}

export default createGeoLineStringInteraction
