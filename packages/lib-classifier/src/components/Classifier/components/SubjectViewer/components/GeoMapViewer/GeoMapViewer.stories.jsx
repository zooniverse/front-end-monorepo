import { useEffect, useState } from 'react'
import { fromLonLat } from 'ol/proj'

import GeoMapViewer from './GeoMapViewer'
import ANTARCTIC_TILE_LAYERS from './antarcticTileLayers.json'

import InputStatus from '@plugins/tasks/components/InputStatus'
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

const MCMURDO_DRY_VALLEYS = [162.5, -77.6]

function AntarcticStory(props) {
  const [map, setMap] = useState(null)

  useEffect(() => {
    if (!map) return
    map.getView().setCenter(fromLonLat(MCMURDO_DRY_VALLEYS, 'EPSG:3031'))
    map.getView().setZoom(9)
  }, [map])

  return <GeoMapViewer {...props} onMapReady={setMap} projection='EPSG:3031' tileLayers={ANTARCTIC_TILE_LAYERS} />
}

export const McMurdoDryValleys = {
  render: () => <AntarcticStory />,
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

const WORKFLOW_VIEW = {
  bbox: [-91.05, 47.96, -90.97, 48.01],
  zoom: 9,
  minZoom: 5,
  maxZoom: 15
}

export const WorkflowViewDefaults = {
  args: {
    viewConfig: WORKFLOW_VIEW,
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
    viewConfig: WORKFLOW_VIEW,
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

export const SideBySide = {
  args: {
    tileLayers: ANTARCTIC_TILE_LAYERS,
    geoJSON: {
      type: 'FeatureCollection',
      features: [],
      bbox: [162.20121, -77.75977, 162.64084, -77.66618],
      view: { projection: 'EPSG:3031' }
    },
    photoGeoJSON: {
      type: 'FeatureCollection',
      features: [],
      image: {
        url: 'https://tiles.notable.science:8632/cog/photo-test.tif',
        width: 2048,
        height: 2048
      }
    }
  }
}

function TiePointPairsStory({ max, ...props }) {
  const [geoDrawingTask] = useState(() => GeoDrawingTask.create({
    taskKey: 'T0',
    activeToolIndex: 0,
    tools: [{ type: 'TiePoint', label: 'Tie points', max }],
    type: 'geoDrawing'
  }))
  const [count, setCount] = useState(0)

  function handleFeaturesChange(featureCollection) {
    const features = featureCollection?.features ?? []
    window.__geoFeatures = features
    setCount(features.length)
  }

  return (
    <>
      <GeoMapViewer {...props} geoDrawingTask={geoDrawingTask} onFeaturesChange={handleFeaturesChange} />
      <div data-testid='pair-status'>
        <InputStatus count={count} tool={geoDrawingTask.tools[0]} />
      </div>
    </>
  )
}

export const TiePointPairs = {
  argTypes: {
    max: {
      control: { type: 'number', min: 0, step: 1 },
      description: 'Maximum number of tie point pairs a volunteer can place. Blank = 4.'
    }
  },
  args: {
    ...SideBySide.args,
    max: undefined
  },
  render: (args) => <TiePointPairsStory {...args} />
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
