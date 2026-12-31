import { useEffect, useMemo, useState } from 'react'
import { fromLonLat } from 'ol/proj'

import GeoMapViewer from './GeoMapViewer'
import { GeoMapPanes } from './GeoMapViewerContainer'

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

const MOCK_IMAGE_BASE64 = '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'

function mockImageURL() {
  const bytes = Uint8Array.from(atob(MOCK_IMAGE_BASE64), char => char.charCodeAt(0))
  return URL.createObjectURL(new Blob([bytes], { type: 'image/tiff' }))
}

export const GeoreferenceImage = {
  render: function GeoreferenceImageStory({ geoJSON, ...args }) {
    const subject = useMemo(() => ({
      ...geoJSON,
      georeference_image: { url: mockImageURL(), width: 256, height: 256 }
    }), [geoJSON])
    return <GeoMapPanes geoJSON={subject} {...args} />
  },
  argTypes: {
    panelLabels: {
      name: 'Panel labels',
      description: 'The names shown on the map and the image. A blank name shows the default.'
    }
  },
  args: {
    panelLabels: { map: 'Map', image: 'Image' },
    tileLayers: ANTARCTIC_LAYERS,
    viewConfig: { projection: 'EPSG:3031' },
    geoJSON: {
      type: 'FeatureCollection',
      features: [],
      bbox: [162.20121, -77.75977, 162.64084, -77.66618]
    }
  }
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
