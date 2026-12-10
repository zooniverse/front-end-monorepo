import TileLayer from 'ol/layer/Tile'
import WebGLTileLayer from 'ol/layer/WebGLTile'
import OSM from 'ol/source/OSM'
import GeoTIFF from 'ol/source/GeoTIFF'
import TileWMS from 'ol/source/TileWMS'
import XYZ from 'ol/source/XYZ'

import loadTileWithTimeout from './loadTileWithTimeout'
import './registerProjections'

const DEFAULT_WMS_FORMAT = 'image/png'

// Sun position in degrees: azimuth clockwise from the top of the map, elevation above the horizon.
export const DEFAULT_LIGHTING = { azimuth: 315, elevation: 45, exaggeration: 1 }

// Values below this are an elevation model's fill for cells without data.
const NO_DATA_CEILING = -1000

function radians (degrees) {
  return ['*', Math.PI / 180, degrees]
}

// Shaded relief from band 1, lit by DEFAULT_LIGHTING: the sun position gdaldem hillshade uses by default.
export function hillshadeStyle () {
  const run = ['/', ['*', 2, ['resolution']], ['var', 'exaggeration']]
  const dzdx = ['/', ['-', ['band', 1, 1, 0], ['band', 1, -1, 0]], run]
  const dzdy = ['/', ['-', ['band', 1, 0, 1], ['band', 1, 0, -1]], run]
  const slope = ['atan', ['sqrt', ['+', ['^', dzdx, 2], ['^', dzdy, 2]]]]
  const aspect = ['clamp', ['atan', ['-', 0, dzdx], dzdy], -Math.PI, Math.PI]
  const sunElevation = radians(['var', 'elevation'])
  const sunAzimuth = radians(['var', 'azimuth'])
  const incidence = ['+',
    ['*', ['sin', sunElevation], ['cos', slope]],
    ['*', ['cos', sunElevation], ['sin', slope], ['cos', ['-', sunAzimuth, aspect]]]
  ]
  const shade = ['*', 255, ['clamp', incidence, 0, 1]]
  return {
    variables: { ...DEFAULT_LIGHTING },
    color: ['case',
      ['<', ['band', 1], NO_DATA_CEILING], ['color', 0, 0, 0, 0],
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
      const cogSource = new GeoTIFF({ sources: [{ url }], normalize: !hillshade })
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
