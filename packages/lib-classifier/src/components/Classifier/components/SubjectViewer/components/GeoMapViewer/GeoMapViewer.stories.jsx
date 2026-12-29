import { useEffect, useState } from 'react'
import { fromLonLat } from 'ol/proj'

import GeoMapViewer from './GeoMapViewer'

import GeoDrawingTask from '@plugins/tasks/experimental/geoDrawing/task/models/GeoDrawingTask'

export default {
  title: 'Subject Viewers / GeoMapViewer',
  component: GeoMapViewer,
}

export const Default = {
  args: {},
}

const MULTI_LAYERS = [
  { type: 'osm', label: 'OpenStreetMap' },
  {
    type: 'xyz',
    label: 'OpenTopoMap',
    url: 'https://a.tile.opentopomap.org/{z}/{x}/{y}.png',
    attributions: '© OpenTopoMap (CC-BY-SA)'
  },
  {
    type: 'wms',
    label: 'MnGeo 2023 imagery',
    url: 'https://imageserver.gisdata.mn.gov/cgi-bin/wms?',
    params: { LAYERS: 'fsa2023' },
    format: 'image/jpeg',
    attributions: 'MnGeo'
  },
  {
    type: 'cog',
    label: 'NAIP 2023 (COG)',
    url: 'https://naipeuwest.blob.core.windows.net/naip/v002/mn/2023/mn_030cm_2023/48091/m_4809149_se_15_030_20230830_20240228.tif',
    attributions: 'USDA NAIP'
  }
]

const COG_CENTER = [-91.906, 48.156]

function MultiLayerStory(props) {
  const [map, setMap] = useState(null)

  useEffect(() => {
    if (!map) return
    map.getView().setCenter(fromLonLat(COG_CENTER))
    map.getView().setZoom(14)
  }, [map])

  return <GeoMapViewer {...props} onMapReady={setMap} tileLayers={MULTI_LAYERS} />
}

export const WithMultipleLayers = {
  render: () => <MultiLayerStory />,
}

export const WithOverlayLayers = {
  args: {
    tileLayers: [
      { type: 'osm', label: 'OpenStreetMap' }
    ],
    overlayLayers: [
      {
        // bbox-templated ArcGIS REST endpoint with open CORS, so the story loads in the browser
        type: 'geojson',
        label: 'NHD Hydrography (NHDFlowline)',
        url: 'https://hydro.nationalmap.gov/arcgis/rest/services/nhd/MapServer/6/query?where=1%3D1&geometry={bbox}&geometryType=esriGeometryEnvelope&inSR=3857&outSR=4326&f=geojson&resultRecordCount=200',
        attributions: 'Source: U.S. Geological Survey, National Hydrography Dataset',
        style: { stroke: { color: 'rgba(20, 80, 180, 0.85)', width: 1.5 } }
      }
    ],
    geoJSON: {
      type: 'FeatureCollection',
      bbox: [-91.05, 47.96, -90.97, 48.01],
      features: [
        {
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [-91.0125, 47.9847]
          },
          properties: {
            name: 'Knife Lake — center pin (test seed)'
          }
        }
      ]
    }
  }
}

export const WithGeoDrawingTask = {
  args: {
    geoDrawingTask: GeoDrawingTask.create({
      taskKey: 'T0',
      tools: [
        {
          type: 'Point',
          label: 'Eiffel Tower Point',
          color: '#ff0000',
        },
      ],
      type: 'geoDrawing',
    }),
    geoJSON: {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [2.2944810, 48.8583701]
          },
        },
      ],
    },
  },
}

const ANTARCTIC_LAYERS = [
  {
    type: 'wms',
    label: 'Landsat mosaic of Antarctica',
    url: 'https://overlord.pgc.umn.edu/arcgis/services/imagery/ant_pgc_composite_mosaic/MapServer/WMSServer',
    params: { LAYERS: '0' },
    format: 'image/jpeg',
    attributions: 'Polar Geospatial Center'
  },
  {
    type: 'wms',
    label: 'Blue Marble',
    url: 'https://gibs.earthdata.nasa.gov/wms/epsg3031/best/wms.cgi',
    params: { LAYERS: 'BlueMarble_ShadedRelief_Bathymetry' },
    format: 'image/jpeg',
    attributions: 'NASA GIBS'
  }
]

export const WorkflowViewSettings = {
  args: {
    viewConfig: {
      bbox: [-91.05, 47.96, -90.97, 48.01],
      zoom: 9,
      minZoom: 5,
      maxZoom: 15,
      rotation: 30
    },
    geoJSON: {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [-91.0125, 47.9847] },
          properties: {}
        }
      ]
    }
  }
}

export const SubjectViewOverrides = {
  args: {
    viewConfig: WorkflowViewSettings.args.viewConfig,
    geoJSON: {
      type: 'FeatureCollection',
      bbox: [-90.60, 47.90, -90.50, 47.95],
      view: { zoom: 13, minZoom: 10 },
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [-90.55, 47.925] },
          properties: {}
        }
      ]
    }
  }
}

export const WorkflowControlSettings = {
  args: {
    controls: { units: false, coordinateSearch: false }
  }
}

export const PolarProjection = {
  args: {
    geoDrawingTask: GeoDrawingTask.create({
      taskKey: 'T0',
      tools: [
        {
          type: 'Point',
          label: 'Lake Bonney',
          color: '#ff0000',
        },
      ],
      type: 'geoDrawing',
    }),
    geoJSON: {
      type: 'FeatureCollection',
      bbox: [161.5, -77.9, 163.9, -77.4],
      features: [
        {
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [162.45, -77.72]
          },
        },
      ],
    },
    viewConfig: { projection: 'EPSG:3031' },
    tileLayers: ANTARCTIC_LAYERS,
  },
}

export const HillshadeBaseLayer = {
  argTypes: {
    azimuth: {
      name: 'Sun direction',
      control: { type: 'range', min: 0, max: 360, step: 1 },
      description: 'Degrees clockwise from the top of the map.'
    },
    elevation: {
      name: 'Sun height',
      control: { type: 'range', min: 0, max: 90, step: 1 },
      description: 'Degrees above the horizon.'
    },
    exaggeration: {
      name: 'Relief exaggeration',
      control: { type: 'range', min: 1, max: 5, step: 0.5 },
      description: 'How many times steeper the terrain is drawn.'
    }
  },
  args: {
    azimuth: 315,
    elevation: 45,
    exaggeration: 1,
    geoJSON: {
      type: 'FeatureCollection',
      bbox: [162.0, -77.76, 162.5, -77.68],
      features: [],
    },
    viewConfig: { projection: 'EPSG:3031' },
    tileLayers: [
      {
        type: 'cog',
        label: 'Elevation',
        url: 'https://pgc-opendata-dems.s3.us-west-2.amazonaws.com/rema/mosaics/v2.0/10m/18_35/18_35_10m_v2.0_dem.tif',
        hillshade: true,
        attributions: 'Polar Geospatial Center, REMA'
      },
      ...ANTARCTIC_LAYERS
    ],
  },
  render: ({ azimuth, elevation, exaggeration, ...rest }) => (
    <GeoMapViewer {...rest} lighting={{ azimuth, elevation, exaggeration }} />
  )
}

export const WithGeoDrawingLineStringTask = {
  argTypes: {
    min_vertices: {
      control: { type: 'number', min: 0, step: 1 },
      description: 'Tool 0 (red): minimum vertices required before the line can be finished. Leave blank for OL\'s default (2).'
    },
    max_vertices: {
      control: { type: 'number', min: 0, step: 1 },
      description: 'Tool 0 (red): maximum vertices allowed. Once reached, the line auto-finishes. Leave blank for no limit.'
    },
    min: {
      control: { type: 'number', min: 0, step: 1 },
      description: 'Tool 0 (red): minimum number of lines a volunteer must draw with this tool for the task to report complete. Leave blank for 0 (no minimum).'
    },
    max: {
      control: { type: 'number', min: 0, step: 1 },
      description: 'Tool 0 (red): maximum number of lines a volunteer can draw with this tool. Once reached, Draw deactivates. Leave blank for no limit.'
    }
  },
  args: {
    min_vertices: undefined,
    max_vertices: undefined,
    min: undefined,
    max: undefined,
    geoJSON: {
      type: 'FeatureCollection',
      bbox: [-91.05, 47.96, -90.97, 48.01],
      features: [
        {
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [-91.0125, 47.9847]
          },
          properties: {
            name: 'Knife Lake center pin (test seed)'
          }
        }
      ]
    },
    onFeaturesChange: (featureCollection) => {
      if (typeof window !== 'undefined') {
        window.__geoFeatureCount = featureCollection?.features?.length ?? 0
      }
    }
  },
  render: ({ min_vertices, max_vertices, min, max, ...rest }) => {
    const redTool = {
      type: 'SegmentedLine',
      label: 'Segmented Line',
      color: '#E65252'
    }
    if (min_vertices !== undefined && min_vertices !== '') redTool.min_vertices = min_vertices
    if (max_vertices !== undefined && max_vertices !== '') redTool.max_vertices = max_vertices
    if (min !== undefined && min !== '') redTool.min = min
    if (max !== undefined && max !== '') redTool.max = max

    const orangeTool = {
      type: 'SegmentedLine',
      label: 'Segmented Line 2',
      color: '#F1AE45'
    }

    const geoDrawingTask = GeoDrawingTask.create({
      taskKey: 'T0',
      activeToolIndex: 0,
      tools: [redTool, orangeTool],
      type: 'geoDrawing'
    })
    return <GeoMapViewer {...rest} geoDrawingTask={geoDrawingTask} />
  }
}

export const WithGeoDrawingPointCreationTask = {
  argTypes: {
    min: {
      control: { type: 'number', min: 0, step: 1 },
      description: 'Minimum number of points a volunteer must create for the task to report complete. 0 = no minimum.'
    },
    max: {
      control: { type: 'number', min: 0, step: 1 },
      description: 'Maximum number of points a volunteer can create. 0 or blank = creation disabled (move-only).'
    },
    seedSubjectPoint: {
      control: 'boolean',
      description: 'Include a point in the subject GeoJSON (auto-drawn, excluded from min/max counts).'
    }
  },
  args: {
    min: 1,
    max: 3,
    seedSubjectPoint: false,
    onFeaturesChange: (featureCollection) => {
      if (typeof window !== 'undefined') {
        window.__geoFeatureCount = featureCollection?.features?.length ?? 0
        window.__geoFeatures = featureCollection?.features ?? []
      }
    }
  },
  render: ({ min, max, seedSubjectPoint, ...rest }) => {
    const pointTool = {
      type: 'Point',
      label: 'Point',
      color: '#E65252'
    }
    if (min !== undefined && min !== '') pointTool.min = min
    if (max !== undefined && max !== '') pointTool.max = max

    const geoDrawingTask = GeoDrawingTask.create({
      taskKey: 'T0',
      activeToolIndex: 0,
      tools: [pointTool],
      type: 'geoDrawing'
    })

    const geoJSON = {
      type: 'FeatureCollection',
      bbox: [-91.05, 47.96, -90.97, 48.01],
      features: seedSubjectPoint
        ? [
            {
              type: 'Feature',
              geometry: {
                type: 'Point',
                coordinates: [-91.0125, 47.9847]
              },
              properties: {
                name: 'Knife Lake center pin (test seed)'
              }
            }
          ]
        : []
    }
    return <GeoMapViewer {...rest} geoDrawingTask={geoDrawingTask} geoJSON={geoJSON} />
  }
}

export const WithoutGeoDrawingTask = {
  args: {
    geoJSON: {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [2.2944810, 48.8583701]
          },
          properties: {
            name: 'Eiffel Tower'
          }
        }
      ]
    }
  }
}
