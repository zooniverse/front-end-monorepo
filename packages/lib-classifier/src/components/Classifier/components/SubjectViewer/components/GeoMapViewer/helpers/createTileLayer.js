import TileLayer from 'ol/layer/Tile'
import WebGLTileLayer from 'ol/layer/WebGLTile'
import OSM from 'ol/source/OSM'
import GeoTIFF from 'ol/source/GeoTIFF'
import TileWMS from 'ol/source/TileWMS'
import XYZ from 'ol/source/XYZ'

import loadTileWithTimeout from './loadTileWithTimeout'
import './registerProjections'

const DEFAULT_WMS_FORMAT = 'image/png'

export const DEFAULT_LIGHTING = { azimuth: 315, elevation: 30, exaggeration: 1 }

// Values below this are a DEM's nodata fill (REMA uses -9999).
const NODATA_CEILING = -1000

function elevation (dx, dy) {
  return ['*', ['var', 'exaggeration'], ['band', 1, dx, dy]]
}

function hillshadeStyle () {
  const pixelSpan = ['*', 2, ['resolution']]
  const dzdx = ['/', ['-', elevation(1, 0), elevation(-1, 0)], pixelSpan]
  const dzdy = ['/', ['-', elevation(0, 1), elevation(0, -1)], pixelSpan]
  const slope = ['atan', ['sqrt', ['+', ['^', dzdx, 2], ['^', dzdy, 2]]]]
  const aspect = ['clamp', ['atan', ['-', 0, dzdx], dzdy], -Math.PI, Math.PI]
  const sunElevation = ['*', Math.PI / 180, ['var', 'elevation']]
  const sunAzimuth = ['*', Math.PI / 180, ['var', 'azimuth']]
  const incidence = ['+',
    ['*', ['sin', sunElevation], ['cos', slope]],
    ['*', ['cos', sunElevation], ['sin', slope], ['cos', ['-', sunAzimuth, aspect]]]
  ]
  const shade = ['*', 255, ['clamp', incidence, 0, 1]]
  return {
    variables: DEFAULT_LIGHTING,
    color: ['case',
      ['<', ['band', 1], NODATA_CEILING], ['color', 0, 0, 0, 0],
      ['color', shade, shade, shade, 1]
    ]
  }
}

function createTileLayer (descriptor) {
  const { type, url, params, attributions, format, projection, hillshade } = descriptor || {}
  let source

  switch (type) {
    case 'osm':
      source = new OSM(attributions ? { attributions } : undefined)
      break

    case 'wms': {
      if (!url) throw new Error('createTileLayer: wms descriptor requires a url')
      if (!params?.LAYERS) {
        throw new Error('createTileLayer: wms descriptor requires params.LAYERS')
      }
      source = new TileWMS({
        url,
        params: { ...params, FORMAT: format || params.FORMAT || DEFAULT_WMS_FORMAT },
        tileLoadFunction: loadTileWithTimeout,
        ...(attributions ? { attributions } : {}),
        ...(projection ? { projection } : {})
      })
      break
    }

    case 'xyz': {
      if (!url) throw new Error('createTileLayer: xyz descriptor requires a url')
      source = new XYZ({
        url,
        tileLoadFunction: loadTileWithTimeout,
        ...(attributions ? { attributions } : {}),
        ...(projection ? { projection } : {})
      })
      break
    }

    case 'cog': {
      if (!url) throw new Error('createTileLayer: cog descriptor requires a url')
      const cogSource = new GeoTIFF({ sources: [{ url }], ...(hillshade ? { normalize: false } : {}) })
      if (attributions) cogSource.setAttributions(attributions)
      if (!hillshade) return new WebGLTileLayer({ source: cogSource })
      return new WebGLTileLayer({ source: cogSource, style: hillshadeStyle(), properties: { hillshade: true } })
    }

    default:
      throw new Error(`createTileLayer: unknown descriptor type "${type}"`)
  }

  return new TileLayer({ preload: 1, source })
}

export default createTileLayer
