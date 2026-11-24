import { useEffect } from 'react'
import { unByKey } from 'ol/Observable'

import createDeleteOverlay from '../helpers/createDeleteOverlay'
import getFeatureStyle from '../helpers/getFeatureStyle'
import isLineStringFeature from '../helpers/isLineStringFeature'
import isPointFeature from '../helpers/isPointFeature'
import { clearSelectedFeature } from '../helpers/mapSelection'

function isFirstVertexStyle(style, feature) {
  const coord = style.getGeometry?.()?.getCoordinates?.()
  if (!coord) return false
  const first = feature.getGeometry().getFirstCoordinate()
  return coord[0] === first[0] && coord[1] === first[1]
}

function isDeletableFeature(feature) {
  return isLineStringFeature(feature) || isPointFeature(feature)
}

export default function useSelectionLayer({
  map,
  source,
  layer,
  select,
  geoDrawingTask,
  hasGeoDrawingTask,
  ariaLabel
}) {
  useEffect(() => {
    if (!map || !layer) return undefined

    let isHoveringDelete = false

    layer.setStyle((feature) => {
      const isSelected = hasGeoDrawingTask && select?.getFeatures().getArray().includes(feature)
      const styles = getFeatureStyle({
        feature,
        geoDrawingTask: hasGeoDrawingTask ? geoDrawingTask : null,
        isSelected,
        resolution: map.getView().getResolution()
      })

      if (!styles || !isSelected || !isHoveringDelete || !isLineStringFeature(feature)) {
        return styles
      }

      return styles.filter((style) => !isFirstVertexStyle(style, feature))
    })

    if (!select || !source) return undefined

    function handleDelete() {
      const current = select.getFeatures()?.item(0)
      if (!isDeletableFeature(current)) return
      source.removeFeature(current)
    }

    const deleteOverlay = createDeleteOverlay({
      map,
      ariaLabel,
      onDelete: handleDelete,
      onHoverChange: (isHovering) => {
        isHoveringDelete = isHovering
        select.getFeatures()?.item(0)?.changed()
      }
    })

    let changeKey = null
    const selectKey = select.on('select', (event) => {
      if (changeKey) { unByKey(changeKey); changeKey = null }
      // OL caches per-feature style; invalidate both sides on a selection swap.
      ;[...(event.deselected || []), ...(event.selected || [])].forEach((feature) => {
        feature?.changed?.()
      })
      layer.changed()

      const selected = event.selected?.[0]
      if (isDeletableFeature(selected)) {
        deleteOverlay.show(selected.getGeometry().getFirstCoordinate())
        changeKey = selected.on('change', () => {
          deleteOverlay.show(selected.getGeometry().getFirstCoordinate())
        })
      } else {
        deleteOverlay.hide()
        isHoveringDelete = false
      }
    })

    // Reset and subject reloads clear the source without a select event, which would orphan the button.
    const removeKey = source.on('removefeature', (event) => {
      if (select.getFeatures().getArray().includes(event.feature)) clearSelectedFeature(select)
    })

    return () => {
      if (changeKey) unByKey(changeKey)
      unByKey(selectKey)
      unByKey(removeKey)
      deleteOverlay.destroy()
    }
  }, [map, source, layer, select, geoDrawingTask, hasGeoDrawingTask, ariaLabel])
}
