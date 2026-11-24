import { useCallback, useEffect, useMemo, useState } from 'react'
import Feature from 'ol/Feature'
import Point from 'ol/geom/Point'
import VectorLayer from 'ol/layer/Vector'
import { unByKey } from 'ol/Observable'
import VectorSource from 'ol/source/Vector'

import { FEATURE_HIT_TOLERANCE_PX } from '../helpers/createGeoLineStringInteraction'
import { isWithinSubjectExtent } from '../helpers/extentConstraint'
import stampCreatedFeature from '../helpers/stampCreatedFeature'
import { countTiePoints, getTiePointStyle, isTiePointFeature } from '../helpers/tiePoints'

function readPairs(source) {
  return source.getFeatures()
    .filter(isTiePointFeature)
    .map(feature => ({ pair: feature.get('pair'), x: feature.get('x'), y: feature.get('y') }))
    .sort((a, b) => a.pair - b.pair)
}

// A pair starts as a pending map half, kept out of the drawn features until its photo half is placed.
export default function useTiePoints({ map, source, layer, select, geoDrawingTask, isActive }) {
  const [pendingSource] = useState(() => new VectorSource())
  const [pendingPair, setPendingPair] = useState(null)
  const [pairs, setPairs] = useState([])
  const activeToolIndex = geoDrawingTask?.activeToolIndex
  const max = geoDrawingTask?.activeTool?.max ?? 0

  useEffect(() => {
    if (!map) return undefined
    const pendingLayer = new VectorLayer({
      source: pendingSource,
      style: feature => getTiePointStyle({ pair: feature.get('pair'), isPending: true })
    })
    // The drawn features stay the top layer.
    const layers = map.getLayers()
    layers.insertAt(layers.getLength() - 1, pendingLayer)
    return () => map.removeLayer(pendingLayer)
  }, [map, pendingSource])

  useEffect(() => {
    if (!source) return undefined
    function read() {
      const nextPairs = readPairs(source)
      setPairs(nextPairs)
      const pendingFeature = pendingSource.getFeatures()[0]
      if (pendingFeature) {
        pendingFeature.set('pair', nextPairs.length + 1)
        setPendingPair(nextPairs.length + 1)
      }
    }
    read()
    const keys = ['addfeature', 'removefeature', 'clear'].map(type => source.on(type, read))
    return () => keys.forEach(unByKey)
  }, [source, pendingSource])

  const isCapped = useCallback(() => (
    !source || countTiePoints(source) >= max || (select?.getFeatures().getLength() ?? 0) > 0
  ), [source, select, max])

  useEffect(() => {
    if (!map || !source || !isActive) return undefined
    const key = map.on('click', (event) => {
      if (isCapped()) return
      if (!isWithinSubjectExtent(map, event.coordinate)) return
      const isOnFeature = map.hasFeatureAtPixel(event.pixel, {
        layerFilter: candidate => candidate === layer,
        hitTolerance: FEATURE_HIT_TOLERANCE_PX
      })
      if (isOnFeature) return
      const pair = countTiePoints(source) + 1
      pendingSource.clear()
      pendingSource.addFeature(new Feature({ geometry: new Point(event.coordinate), pair, pending: true }))
      setPendingPair(pair)
    })
    return () => {
      unByKey(key)
      pendingSource.clear()
      setPendingPair(null)
    }
  }, [map, source, layer, pendingSource, isActive, isCapped])

  const completePair = useCallback(({ x, y }) => {
    const pendingFeature = pendingSource.getFeatures()[0]
    if (!pendingFeature || !source) return
    const feature = new Feature({
      geometry: pendingFeature.getGeometry().clone(),
      pair: pendingFeature.get('pair'),
      x,
      y
    })
    stampCreatedFeature(feature, { activeToolIndex, geoDrawingTask })
    pendingSource.clear()
    setPendingPair(null)
    source.addFeature(feature)
  }, [source, pendingSource, activeToolIndex, geoDrawingTask])

  const placer = useMemo(() => ({ isCapped }), [isCapped])

  return { completePair, pairs, pendingPair, placer }
}
