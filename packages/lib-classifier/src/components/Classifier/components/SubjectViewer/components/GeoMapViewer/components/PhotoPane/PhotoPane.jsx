import { arrayOf, func, number, shape, string } from 'prop-types'
import { useEffect, useRef, useState } from 'react'
import styled from 'styled-components'
import Feature from 'ol/Feature'
import Map from 'ol/Map'
import { unByKey } from 'ol/Observable'
import View from 'ol/View'
import { containsCoordinate } from 'ol/extent'
import Point from 'ol/geom/Point'
import VectorLayer from 'ol/layer/Vector'
import WebGLTileLayer from 'ol/layer/WebGLTile'
import Projection from 'ol/proj/Projection'
import GeoTIFF from 'ol/source/GeoTIFF'
import VectorSource from 'ol/source/Vector'

import { useTranslation } from '@translations/i18n'
import PaneControls from '../PaneControls'
import ResetViewButton from '../ResetViewButton'
import RotateButton from '../RotateButton'
import ZoomInButton from '../ZoomInButton'
import ZoomOutButton from '../ZoomOutButton'
import { ROTATION_STEP_DEGREES } from '../../helpers/constants'
import { getTiePointStyle } from '../../helpers/tiePoints'
import { rotateView, zoomView } from '../../helpers/viewActions'

export const PHOTO_PROJECTION_CODE = 'photo-pixels'

const NO_TIE_POINTS = []

const Pane = styled.div`
  min-height: 400px;
  min-width: 0;
  position: relative;
`

const PhotoContainer = styled.div`
  background: #222;
  cursor: ${props => props.$placing ? 'crosshair' : 'auto'};
  height: 100%;
  min-height: 400px;
`

function fitWholePhoto(photoMap, view) {
  view.setRotation(0)
  view.fit(view.getProjection().getExtent(), { size: photoMap.getSize() })
}

// Image pixels count from the photo's top left corner; the pane's coordinates count up from its bottom left.
export function toImagePixel([x, y], [west, , , north]) {
  return { x: Math.round((x - west) * 100) / 100, y: Math.round((north - y) * 100) / 100 }
}

export function fromImagePixel({ x, y }, [west, , , north]) {
  return [west + x, north - y]
}

function PhotoPane({ image, onPhotoClick = undefined, pendingPair = null, tiePoints = NO_TIE_POINTS }) {
  const containerRef = useRef()
  const [state, setState] = useState({ map: null, markers: null, extent: null })
  const { map, markers, extent } = state
  const { t } = useTranslation('components')
  const url = image?.url

  useEffect(() => {
    if (!url) return undefined
    const source = new GeoTIFF({ sources: [{ url }] })
    const markerSource = new VectorSource()
    const photoMap = new Map({
      target: containerRef.current,
      layers: [
        new WebGLTileLayer({ source }),
        new VectorLayer({
          source: markerSource,
          style: feature => getTiePointStyle({ pair: feature.get('pair') })
        })
      ],
      controls: []
    })
    let cancelled = false
    // A photo has no map position: its source reports a pixel extent and no projection.
    source.getView().then(({ extent: photoExtent }) => {
      if (cancelled) return
      const view = new View({
        constrainRotation: false,
        projection: new Projection({ code: PHOTO_PROJECTION_CODE, units: 'pixels', extent: photoExtent })
      })
      fitWholePhoto(photoMap, view)
      photoMap.setView(view)
      setState(current => ({ ...current, extent: photoExtent }))
    }).catch((error) => console.error(error))
    setState({ map: photoMap, markers: markerSource, extent: null })
    return () => {
      cancelled = true
      photoMap.setTarget(undefined)
      setState({ map: null, markers: null, extent: null })
    }
  }, [url])

  useEffect(() => {
    if (!markers || !extent) return
    markers.clear()
    markers.addFeatures(tiePoints.map(({ pair, x, y }) => (
      new Feature({ geometry: new Point(fromImagePixel({ x, y }, extent)), pair })
    )))
  }, [markers, extent, tiePoints])

  useEffect(() => {
    if (!map || !extent || !onPhotoClick) return undefined
    const key = map.on('click', (event) => {
      if (containsCoordinate(extent, event.coordinate)) onPhotoClick(toImagePixel(event.coordinate, extent))
    })
    return () => unByKey(key)
  }, [map, extent, onPhotoClick])

  return (
    <Pane>
      <PaneControls label={t('SubjectViewer.GeoMapViewer.photoControlsLabel')}>
        <ZoomInButton onClick={() => map && zoomView(map.getView(), 1)} />
        <ZoomOutButton onClick={() => map && zoomView(map.getView(), -1)} />
        <RotateButton direction='left' onClick={() => map && rotateView(map.getView(), -ROTATION_STEP_DEGREES)} />
        <RotateButton direction='right' onClick={() => map && rotateView(map.getView(), ROTATION_STEP_DEGREES)} />
        <ResetViewButton onClick={() => map && fitWholePhoto(map, map.getView())} />
      </PaneControls>
      <PhotoContainer
        ref={containerRef}
        $placing={pendingPair !== null}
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
  onPhotoClick: func,
  pendingPair: number,
  tiePoints: arrayOf(shape({
    pair: number.isRequired,
    x: number.isRequired,
    y: number.isRequired
  }))
}

export default PhotoPane
