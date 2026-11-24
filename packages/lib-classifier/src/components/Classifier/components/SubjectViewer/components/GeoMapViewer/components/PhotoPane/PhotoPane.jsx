import { number, shape, string } from 'prop-types'
import { useEffect, useRef, useState } from 'react'
import styled from 'styled-components'
import Map from 'ol/Map'
import View from 'ol/View'
import WebGLTileLayer from 'ol/layer/WebGLTile'
import Projection from 'ol/proj/Projection'
import GeoTIFF from 'ol/source/GeoTIFF'

import { useTranslation } from '@translations/i18n'

export const PHOTO_PROJECTION_CODE = 'photo-pixels'

const PhotoContainer = styled.div`
  background: #222;
  height: 100%;
  min-height: 400px;
  min-width: 0;
`

function PhotoPane({ image }) {
  const containerRef = useRef()
  const [, setMap] = useState(null)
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
        projection: new Projection({ code: PHOTO_PROJECTION_CODE, units: 'pixels', extent })
      })
      view.fit(extent, { size: photoMap.getSize() })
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
    <PhotoContainer
      ref={containerRef}
      aria-label={t('SubjectViewer.GeoMapViewer.photoLabel')}
      role='region'
      className='photo-pane'
      tabIndex={0}
    />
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
