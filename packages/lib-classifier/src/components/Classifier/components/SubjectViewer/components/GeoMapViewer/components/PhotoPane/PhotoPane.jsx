import { arrayOf, bool, func, number, shape, string } from 'prop-types'
import { useEffect, useRef, useState } from 'react'
import styled from 'styled-components'
import Feature from 'ol/Feature'
import Map from 'ol/Map'
import View from 'ol/View'
import { containsCoordinate } from 'ol/extent'
import Point from 'ol/geom/Point'
import Translate from 'ol/interaction/Translate'
import VectorLayer from 'ol/layer/Vector'
import WebGLTileLayer from 'ol/layer/WebGLTile'
import Projection from 'ol/proj/Projection'
import GeoTIFF from 'ol/source/GeoTIFF'
import VectorSource from 'ol/source/Vector'

import { useTranslation } from '@translations/i18n'
import PaneControls from '../PaneControls'
import PaneLabel from '../PaneLabel'
import ResetViewButton from '../ResetViewButton'
import RotateButton from '../RotateButton'
import ZoomInButton from '../ZoomInButton'
import ZoomOutButton from '../ZoomOutButton'
import { ROTATION_STEP_DEGREES } from '../../helpers/constants'
import createDeleteOverlay from '../../helpers/createDeleteOverlay'
import { FEATURE_HIT_TOLERANCE_PX } from '../../helpers/createGeoLineStringInteraction'
import createPaneInteractions from '../../helpers/createPaneInteractions'
import { isPixelNearPointCenter } from '../../helpers/hitTesting'
import { getTiePointStyle } from '../../helpers/tiePoints'
import { rotateView, zoomView } from '../../helpers/viewActions'

export const PHOTO_PROJECTION_CODE = 'photo-pixels'

const NO_TIE_POINTS = { canPlace: false, pairs: [], pendingPhoto: null, selectedPair: null }

const Pane = styled.div`
  min-height: 400px;
  min-width: 0;
  position: relative;
`

const PhotoContainer = styled.div`
  background: #222;
  cursor: default;
  height: 100%;
  min-height: 400px;
`

function fitWholePhoto(photoMap, view, rotation = 0) {
  view.setRotation((rotation * Math.PI) / 180)
  view.fit(view.getProjection().getExtent(), { size: photoMap.getSize() })
}

// The map bearing the photo's top edge points at, in degrees clockwise from the map's north.
// A transform's matrix [a, b, tx, d, e, ty] places a photo pixel on the map: east = a*x + b*y + tx, north = d*x + e*y + ty.
export function getTransformRotation(transform) {
  const [a, , , d] = transform?.matrix ?? []
  if (!Number.isFinite(a) || !Number.isFinite(d) || (a === 0 && d === 0)) return 0
  return (Math.atan2(-d, a) * 180) / Math.PI
}

// Image pixels count from the photo's top left corner; the pane's coordinates count up from its bottom left.
export function toImagePixel([x, y], [west, , , north]) {
  return { x: Math.round((x - west) * 100) / 100, y: Math.round((north - y) * 100) / 100 }
}

export function fromImagePixel({ x, y }, [west, , , north]) {
  return [west + x, north - y]
}

export function clampToExtent([x, y], [west, south, east, north]) {
  return [Math.min(Math.max(x, west), east), Math.min(Math.max(y, south), north)]
}

// The same pointer the map shows over its own points.
export function getPhotoCursor({ isDragging = false, isOverSelected = false, isOverMarker = false, canPlace = false, isOnPhoto = false } = {}) {
  if (isDragging) return 'grabbing'
  if (isOverSelected) return 'grab'
  if (isOverMarker) return 'pointer'
  return canPlace && isOnPhoto ? 'crosshair' : 'default'
}

const NO_PHOTO = { map: null, markers: null, extent: null, deleteOverlay: null }

function PhotoPane({ image, label = '', onViewReady = undefined, rotation = 0, tiePoints = NO_TIE_POINTS }) {
  const containerRef = useRef()
  const [state, setState] = useState(NO_PHOTO)
  const { map, markers, extent, deleteOverlay } = state
  const { t } = useTranslation('components')
  const url = image?.url
  const { pairs, pendingPhoto, selectedPair } = tiePoints
  const deleteLabel = t('SubjectViewer.GeoMapViewer.DeleteOverlay.ariaLabel')
  // The pane's listeners are bound once per photo; they read the latest tie points through this.
  const latest = useRef(tiePoints)
  latest.current = tiePoints

  useEffect(() => {
    if (!url) return undefined
    const source = new GeoTIFF({ sources: [{ url }] })
    const markerSource = new VectorSource()
    const markerLayer = new VectorLayer({
      source: markerSource,
      style: feature => getTiePointStyle({
        pair: feature.get('pair'),
        isPending: !!feature.get('pending'),
        isSelected: !!feature.get('selected')
      })
    })
    const translate = new Translate({
      layers: [markerLayer],
      filter: feature => !!feature.get('selected'),
      hitTolerance: FEATURE_HIT_TOLERANCE_PX
    })
    const photoMap = new Map({
      target: containerRef.current,
      layers: [new WebGLTileLayer({ source }), markerLayer],
      controls: [],
      interactions: createPaneInteractions().extend([translate])
    })
    const photoDeleteOverlay = createDeleteOverlay({
      map: photoMap,
      ariaLabel: deleteLabel,
      onDelete: () => latest.current.deletePair?.(latest.current.selectedPair)
    })
    let photoExtent = null

    function showCursor(state) {
      photoMap.getViewport().style.cursor = getPhotoCursor(state)
    }

    photoMap.on('pointermove', (event) => {
      if (event.dragging) return
      const hovered = markerSource.getFeatures().filter(feature => !feature.get('pending') && isPixelNearPointCenter({
        pixel: event.pixel,
        pointPixel: photoMap.getPixelFromCoordinate(feature.getGeometry().getCoordinates())
      }))
      showCursor({
        isOverSelected: hovered.some(feature => feature.get('selected')),
        isOverMarker: hovered.length > 0,
        canPlace: latest.current.canPlace,
        isOnPhoto: !!photoExtent && containsCoordinate(photoExtent, event.coordinate)
      })
    })
    translate.on('translatestart', () => showCursor({ isDragging: true }))
    translate.on('translating', (event) => {
      photoDeleteOverlay.show(event.features.item(0).getGeometry().getCoordinates())
    })
    translate.on('translateend', (event) => {
      showCursor({ isOverSelected: true })
      const feature = event.features.item(0)
      const dropped = clampToExtent(feature.getGeometry().getCoordinates(), photoExtent)
      feature.getGeometry().setCoordinates(dropped)
      photoDeleteOverlay.show(dropped)
      latest.current.movePhotoHalf?.(feature.get('pair'), toImagePixel(dropped, photoExtent))
    })
    photoMap.on('singleclick', (event) => {
      if (!photoExtent) return
      const marker = photoMap.forEachFeatureAtPixel(event.pixel, feature => feature, {
        layerFilter: candidate => candidate === markerLayer,
        hitTolerance: FEATURE_HIT_TOLERANCE_PX
      })
      if (marker && !marker.get('pending')) {
        latest.current.selectPair?.(marker.get('pair'))
      } else if (latest.current.selectedPair !== null) {
        latest.current.selectPair?.(null)
      } else if (containsCoordinate(photoExtent, event.coordinate)) {
        latest.current.placeOnPhoto?.(toImagePixel(event.coordinate, photoExtent))
      }
    })

    let cancelled = false
    // A photo has no map position: its source reports a pixel extent and no projection.
    source.getView().then(({ extent: sourceExtent }) => {
      if (cancelled) return
      photoExtent = sourceExtent
      const view = new View({
        constrainRotation: false,
        projection: new Projection({ code: PHOTO_PROJECTION_CODE, units: 'pixels', extent: photoExtent })
      })
      fitWholePhoto(photoMap, view, rotation)
      photoMap.setView(view)
      setState(current => ({ ...current, extent: photoExtent }))
    }).catch((error) => console.error(error))
    setState({ map: photoMap, markers: markerSource, extent: null, deleteOverlay: photoDeleteOverlay })
    return () => {
      cancelled = true
      photoDeleteOverlay.destroy()
      photoMap.setTarget(undefined)
      setState(NO_PHOTO)
    }
  }, [url, rotation, deleteLabel])

  // The photo's view exists once its extent is known.
  useEffect(() => {
    onViewReady?.(map && extent ? { map, extent } : null)
  }, [map, extent, onViewReady])

  useEffect(() => {
    if (!markers || !extent) return
    const features = pairs.map(({ pair, x, y }) => (
      new Feature({ geometry: new Point(fromImagePixel({ x, y }, extent)), pair, selected: pair === selectedPair })
    ))
    if (pendingPhoto) {
      features.push(new Feature({ geometry: new Point(fromImagePixel(pendingPhoto, extent)), pair: pairs.length + 1, pending: true }))
    }
    markers.clear()
    markers.addFeatures(features)
    const selected = pairs.find(({ pair }) => pair === selectedPair)
    if (selected) deleteOverlay.show(fromImagePixel(selected, extent))
    else deleteOverlay.hide()
  }, [markers, extent, deleteOverlay, pairs, pendingPhoto, selectedPair])

  return (
    <Pane>
      <PaneLabel text={label} />
      <PaneControls label={t('SubjectViewer.GeoMapViewer.photoControlsLabel')}>
        <ZoomInButton onClick={() => map && zoomView(map.getView(), 1)} />
        <ZoomOutButton onClick={() => map && zoomView(map.getView(), -1)} />
        <RotateButton direction='left' onClick={() => map && rotateView(map.getView(), -ROTATION_STEP_DEGREES)} />
        <RotateButton direction='right' onClick={() => map && rotateView(map.getView(), ROTATION_STEP_DEGREES)} />
        <ResetViewButton onClick={() => map && fitWholePhoto(map, map.getView(), rotation)} />
      </PaneControls>
      <PhotoContainer
        ref={containerRef}
        aria-label={t('SubjectViewer.GeoMapViewer.photoLabel')}
        role='region'
        className='photo-pane'
        tabIndex={0}
      />
    </Pane>
  )
}

PhotoPane.propTypes = {
  image: shape({
    url: string.isRequired,
    width: number,
    height: number
  }),
  label: string,
  onViewReady: func,
  rotation: number,
  tiePoints: shape({
    canPlace: bool,
    deletePair: func,
    movePhotoHalf: func,
    pairs: arrayOf(shape({
      pair: number.isRequired,
      x: number.isRequired,
      y: number.isRequired
    })).isRequired,
    pendingPhoto: shape({ x: number.isRequired, y: number.isRequired }),
    placeOnPhoto: func,
    selectPair: func,
    selectedPair: number
  })
}

export default PhotoPane
