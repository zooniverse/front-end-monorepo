import { transformExtent } from 'ol/proj'

import { geoJSONOptions } from './constants'

export default function getViewportBbox(map) {
  const size = map?.getSize?.()
  if (!size) return null
  const extent = map.getView().calculateExtent(size)
  const { dataProjection, featureProjection } = geoJSONOptions(map)
  return transformExtent(extent, featureProjection, dataProjection)
}
