import { number, shape, string } from 'prop-types'
import { useEffect, useRef, useState } from 'react'
import styled from 'styled-components'
import Map from 'ol/Map'
import View from 'ol/View'
import WebGLTileLayer from 'ol/layer/WebGLTile'
import Projection from 'ol/proj/Projection'
import GeoTIFF from 'ol/source/GeoTIFF'

import { useTranslation } from '@translations/i18n'
import PaneControls from '../PaneControls'
import ResetViewButton from '../ResetViewButton'
import RotateButton from '../RotateButton'
import ZoomInButton from '../ZoomInButton'
import ZoomOutButton from '../ZoomOutButton'
import { ROTATION_STEP_DEGREES } from '../../helpers/constants'
import { rotateView, zoomView } from '../../helpers/viewActions'

export const PHOTO_PROJECTION_CODE = 'photo-pixels'

const Pane = styled.div`
  min-height: 400px;
  min-width: 0;
  position: relative;
`

const PhotoContainer = styled.div`
  background: #222;
  height: 100%;
  min-height: 400px;
`

function fitWholePhoto(photoMap, view) {
  view.setRotation(0)
  view.fit(view.getProjection().getExtent(), { size: photoMap.getSize() })
}

function PhotoPane({ image }) {
  const containerRef = useRef()
  const [map, setMap] = useState(null)
  const { t } = useTranslation('components')
  const url = image?.url

  useEffect(() => {
    if (!url) return undefined
    const source = new GeoTIFF({ sources: [{ url }] })
    const photoMap = new Map({
      target: containerRef.current,
      layers: [new WebGLTileLayer({ source })],
      controls: []
    })
    let cancelled = false
    // A photo has no map position: its source reports a pixel extent and no projection.
    source.getView().then(({ extent }) => {
      if (cancelled) return
      const view = new View({
        constrainRotation: false,
        projection: new Projection({ code: PHOTO_PROJECTION_CODE, units: 'pixels', extent })
      })
      fitWholePhoto(photoMap, view)
      photoMap.setView(view)
    }).catch((error) => console.error(error))
    setMap(photoMap)
    return () => {
      cancelled = true
      photoMap.setTarget(undefined)
      setMap(null)
    }
  }, [url])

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
  })
}

export default PhotoPane
