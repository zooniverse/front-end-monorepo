import { primaryAction } from 'ol/events/condition'
import Modify from 'ol/interaction/Modify'

import { clampToSubjectExtent } from './extentConstraint'
import { getPathVertices, isPathFeature, setPathVertices } from './pathFeatures'

export function hasPathFeature(features) {
  return Boolean(features?.some(isPathFeature))
}

function clampFeaturesToSubjectExtent(map, features) {
  features.filter(isPathFeature).forEach((feature) => {
    setPathVertices(feature, getPathVertices(feature).map((coordinate) => clampToSubjectExtent(map, coordinate)))
    feature.changed()
  })
}

function createGeoLineStringModifyInteraction({
  map,
  selectInteraction,
  onModifyEnd,
  getMaxVertices
}) {
  let isModifying = false

  function getSelectedLineStringVertexCount() {
    const feature = selectInteraction.getFeatures().getArray().find(isPathFeature)
    if (!feature) return null
    return getPathVertices(feature).length
  }

  const modify = new Modify({
    features: selectInteraction.getFeatures(),
    pixelTolerance: 10,
    condition: (event) => primaryAction(event) && hasPathFeature(selectInteraction.getFeatures().getArray()),
    insertVertexCondition: () => {
      const max = typeof getMaxVertices === 'function' ? getMaxVertices() : undefined
      if (typeof max !== 'number') return true
      const count = getSelectedLineStringVertexCount()
      if (count === null) return true
      return count < max
    }
  })

  const startKey = modify.on('modifystart', () => { isModifying = true })
  const endKey = modify.on('modifyend', (event) => {
    isModifying = false
    clampFeaturesToSubjectExtent(map, event.features.getArray())
    onModifyEnd?.()
  })

  map.addInteraction(modify)
  modify.setActive(false)

  return {
    isModifying() {
      return isModifying
    },
    setActive(active) {
      modify.setActive(active)
      if (!active) isModifying = false
    },
    destroy() {
      modify.un('modifystart', startKey.listener)
      modify.un('modifyend', endKey.listener)
      modify.setActive(false)
      isModifying = false
      map.removeInteraction(modify)
    }
  }
}

export default createGeoLineStringModifyInteraction
