import { useEffect, useState } from 'react'
import WebGLTileLayer from 'ol/layer/WebGLTile'
import { addCoordinateTransforms } from 'ol/proj'
import Projection from 'ol/proj/Projection'
import GeoTIFF from 'ol/source/GeoTIFF'

import { applyPhotoTransform, invertPhotoTransform } from '../helpers/photoTransform'

let placements = 0

// Draws the photo over the map, placed by a transform's matrix. The photo becomes a map source in a
// projection of its own, whose way to and from the map's projection is that matrix.
export default function usePhotoOverlay({ map, url, matrix, opacity, isShown }) {
  const [overlay, setOverlay] = useState(null)

  useEffect(() => {
    const toPhoto = matrix && invertPhotoTransform(matrix)
    if (!map || !url || !isShown || !toPhoto) return undefined
    let photoExtent = null
    const [a, , , d] = matrix
    const projection = new Projection({
      code: `photo-on-map-${++placements}`,
      units: 'm',
      metersPerUnit: Math.hypot(a, d),
      getPointResolution: resolution => resolution
    })
    // The source counts up from the photo's bottom left corner; the matrix counts down from its top left.
    addCoordinateTransforms(
      projection,
      map.getView().getProjection(),
      ([x, y]) => applyPhotoTransform(matrix, [x - photoExtent[0], photoExtent[3] - y]),
      (coordinate) => {
        const [x, y] = applyPhotoTransform(toPhoto, coordinate)
        return [photoExtent[0] + x, photoExtent[3] - y]
      }
    )
    const source = new GeoTIFF({ sources: [{ url }], projection })
    const layer = new WebGLTileLayer({ source, opacity, properties: { photoOverlay: true, matrix } })
    let cancelled = false
    source.getView().then(({ extent }) => {
      if (cancelled) return
      photoExtent = extent
      projection.setExtent(extent)
      // Above the base map, beneath every drawn feature.
      map.getLayers().insertAt(1, layer)
      setOverlay(layer)
    }).catch(error => console.error(error))
    return () => {
      cancelled = true
      map.removeLayer(layer)
      layer.dispose()
      source.dispose()
      setOverlay(null)
    }
  }, [map, url, matrix, isShown])

  useEffect(() => {
    overlay?.setOpacity(opacity)
  }, [overlay, opacity])
}
