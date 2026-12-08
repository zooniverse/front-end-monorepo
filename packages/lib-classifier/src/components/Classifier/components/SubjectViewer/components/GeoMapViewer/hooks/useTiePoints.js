import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Feature from 'ol/Feature'
import Point from 'ol/geom/Point'
import VectorLayer from 'ol/layer/Vector'
import { unByKey } from 'ol/Observable'
import VectorSource from 'ol/source/Vector'

import { FEATURE_HIT_TOLERANCE_PX } from '../helpers/createGeoLineStringInteraction'
import { isWithinSubjectExtent } from '../helpers/extentConstraint'
import { clearSelectedFeature, selectFirstFeature } from '../helpers/mapSelection'
import stampCreatedFeature from '../helpers/stampCreatedFeature'
import { countTiePoints, getTiePointStyle, isTiePointFeature, renumberTiePoints } from '../helpers/tiePoints'

function readPairs(source) {
  return source.getFeatures()
    .filter(isTiePointFeature)
    .map(feature => ({
      pair: feature.get('pair'),
      x: feature.get('x'),
      y: feature.get('y'),
      coordinate: feature.getGeometry().getCoordinates()
    }))
    .sort((a, b) => a.pair - b.pair)
}

function isSamePairs(a, b) {
  return a.length === b.length && a.every((item, index) => (
    item.pair === b[index].pair && item.x === b[index].x && item.y === b[index].y &&
      item.coordinate[0] === b[index].coordinate[0] && item.coordinate[1] === b[index].coordinate[1]
  ))
}

function findPair(source, pair) {
  return source?.getFeatures().find(feature => feature.get('pair') === pair)
}

// A pair starts as one pending half, on either pane, kept out of the drawn features until its other half is placed.
// The map's selection is the one selection: a pair is selected when its feature is.
export default function useTiePoints({ map, source, layer, select, geoDrawingTask, isActive }) {
  const [pendingSource] = useState(() => new VectorSource())
  const pendingRef = useRef(null)
  const [pending, setPendingState] = useState(null)
  const [pairs, setPairs] = useState([])
  const [selectedPair, setSelectedPair] = useState(null)
  const activeToolIndex = geoDrawingTask?.activeToolIndex
  const max = geoDrawingTask?.activeTool?.max ?? 0

  const setPending = useCallback((next) => {
    pendingRef.current = next
    setPendingState(next)
  }, [])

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
    pendingSource.clear()
    if (pending?.side !== 'map') return
    pendingSource.addFeature(new Feature({ geometry: new Point(pending.coordinate), pair: pairs.length + 1, pending: true }))
  }, [pendingSource, pending, pairs.length])

  useEffect(() => {
    if (!source) return undefined
    function read() {
      const nextPairs = readPairs(source)
      setPairs(current => (isSamePairs(current, nextPairs) ? current : nextPairs))
      const selected = select?.getFeatures().item(0)
      setSelectedPair(isTiePointFeature(selected) ? selected.get('pair') : null)
    }
    read()
    const keys = [
      ...['addfeature', 'removefeature', 'changefeature', 'clear'].map(type => source.on(type, read)),
      // Deferred, so the numbers never change while the source is still removing features.
      source.on('removefeature', () => Promise.resolve().then(() => renumberTiePoints(source))),
      source.on('clear', () => {
        setPending(null)
        clearSelectedFeature(select)
      })
    ]
    if (select) keys.push(select.on('select', read))
    return () => keys.forEach(unByKey)
  }, [source, select, setPending])

  useEffect(() => {
    if (!isActive) setPending(null)
  }, [isActive, setPending])

  const mayPlace = useCallback(() => (
    isActive && !!source && countTiePoints(source) < max && (select?.getFeatures().getLength() ?? 0) === 0
  ), [isActive, source, select, max])

  const place = useCallback((half) => {
    if (!mayPlace()) return
    const started = pendingRef.current
    if (!started || started.side === half.side) {
      setPending(half)
      return
    }
    const { coordinate } = half.side === 'map' ? half : started
    const { x, y } = half.side === 'photo' ? half : started
    const feature = new Feature({ geometry: new Point(coordinate), pair: countTiePoints(source) + 1, x, y })
    stampCreatedFeature(feature, { activeToolIndex, geoDrawingTask })
    setPending(null)
    source.addFeature(feature)
  }, [mayPlace, setPending, source, activeToolIndex, geoDrawingTask])

  useEffect(() => {
    if (!map || !isActive) return undefined
    const key = map.on('singleclick', (event) => {
      if (!mayPlace() || !isWithinSubjectExtent(map, event.coordinate)) return
      const isOnFeature = map.hasFeatureAtPixel(event.pixel, {
        layerFilter: candidate => candidate === layer,
        hitTolerance: FEATURE_HIT_TOLERANCE_PX
      })
      if (isOnFeature) return
      // Deferred until the map's selection has handled this click, so a pair it completes is not selected by it.
      Promise.resolve().then(() => place({ side: 'map', coordinate: event.coordinate }))
    })
    return () => unByKey(key)
  }, [map, layer, isActive, mayPlace, place])

  const placeOnPhoto = useCallback(({ x, y }) => place({ side: 'photo', x, y }), [place])

  const selectPair = useCallback((pair) => {
    if (!isActive || !select) return
    const feature = pair === null ? undefined : findPair(source, pair)
    if (select.getFeatures().item(0) === feature) return
    clearSelectedFeature(select)
    if (feature) selectFirstFeature(select, [feature])
  }, [isActive, select, source])

  const movePhotoHalf = useCallback((pair, { x, y }) => {
    findPair(source, pair)?.setProperties({ x, y })
  }, [source])

  const deletePair = useCallback((pair) => {
    const feature = findPair(source, pair)
    if (!feature) return
    source.removeFeature(feature)
    clearSelectedFeature(select)
  }, [source, select])

  const placer = useMemo(() => ({ isCapped: () => !mayPlace() }), [mayPlace])

  return {
    canPlace: isActive && pairs.length < max && selectedPair === null,
    deletePair,
    movePhotoHalf,
    pairs,
    pendingPhoto: pending?.side === 'photo' ? pending : null,
    placeOnPhoto,
    placer,
    selectPair,
    selectedPair
  }
}
