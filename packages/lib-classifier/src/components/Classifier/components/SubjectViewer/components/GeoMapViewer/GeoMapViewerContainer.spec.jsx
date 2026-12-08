import { renderHook, waitFor } from '@testing-library/react'
import { getPhotoUrl, storeMapper, usePhotoGeoJSON } from './GeoMapViewerContainer'
import WorkflowConfiguration from '@store/WorkflowStore/Workflow/WorkflowConfiguration'

function buildStore (overrides = {}) {
  return {
    subjects: { active: { id: 'subject-1', stepHistory: { latest: null } } },
    subjectViewer: { loadingState: 'success' },
    workflowSteps: { activeStepTasks: [] },
    workflows: {
      active: {
        configuration: {
          subject_viewer: 'geoMap',
          subject_viewer_config: {}
        }
      }
    },
    ...overrides
  }
}

describe('Component > GeoMapViewerContainer > getPhotoUrl', function () {
  const base = { type: 'application', url: 'https://example.org/base.json' }
  const photo = { type: 'application', url: 'https://example.org/photo.json' }
  const thumbnail = { type: 'image', url: 'https://example.org/thumbnail.jpg' }

  it('returns the second JSON location', function () {
    expect(getPhotoUrl({ locations: [base, photo, thumbnail] })).to.equal(photo.url)
  })

  it('skips a thumbnail that sits between the two JSON locations', function () {
    expect(getPhotoUrl({ locations: [base, thumbnail, photo] })).to.equal(photo.url)
  })

  it('returns undefined for a subject with one JSON location', function () {
    expect(getPhotoUrl({ locations: [base, thumbnail] })).to.equal(undefined)
  })

  it('returns undefined when there is no subject', function () {
    expect(getPhotoUrl(undefined)).to.equal(undefined)
  })
})

describe('Component > GeoMapViewerContainer > storeMapper', function () {
  it('forwards tile_layers from subject_viewer_config as the tileLayers prop', function () {
    const tileLayers = [
      { type: 'osm', label: 'OpenStreetMap' },
      {
        type: 'wms',
        label: '2023 imagery',
        url: 'https://imageserver.gisdata.mn.gov/cgi-bin/wms',
        params: { LAYERS: 'fsa2023' }
      }
    ]
    const store = buildStore({
      workflows: {
        active: {
          configuration: {
            subject_viewer: 'geoMap',
            subject_viewer_config: { tile_layers: tileLayers }
          }
        }
      }
    })
    const result = storeMapper(store)
    expect(result.tileLayers).to.deep.equal(tileLayers)
  })

  it('forwards projection from subject_viewer_config', function () {
    const store = buildStore({
      workflows: {
        active: {
          configuration: {
            subject_viewer: 'geoMap',
            subject_viewer_config: { projection: 'EPSG:3031' }
          }
        }
      }
    })
    expect(storeMapper(store).projection).to.equal('EPSG:3031')
  })

  it('forwards controls and pane_labels from subject_viewer_config', function () {
    const controls = { units: false, defaultUnit: 'miles', coordinateSearch: false, measure: false }
    const paneLabels = { map: 'Map', photo: 'Air photo' }
    const store = buildStore({
      workflows: {
        active: {
          configuration: {
            subject_viewer: 'geoMap',
            subject_viewer_config: { controls, pane_labels: paneLabels }
          }
        }
      }
    })
    const result = storeMapper(store)
    expect(result.controls).to.deep.equal(controls)
    expect(result.paneLabels).to.deep.equal(paneLabels)
  })

  it('forwards split from subject_viewer_config', function () {
    const store = buildStore({
      workflows: {
        active: {
          configuration: {
            subject_viewer: 'geoMap',
            subject_viewer_config: { split: 35 }
          }
        }
      }
    })
    expect(storeMapper(store).split).to.equal(35)
  })

  it('leaves controls and paneLabels undefined when subject_viewer_config has none', function () {
    const result = storeMapper(buildStore())
    expect(result.controls).to.equal(undefined)
    expect(result.paneLabels).to.equal(undefined)
  })

  it('leaves projection undefined when subject_viewer_config has none', function () {
    expect(storeMapper(buildStore()).projection).to.equal(undefined)
  })

  it('returns an empty tileLayers array when subject_viewer_config has no tile_layers', function () {
    const result = storeMapper(buildStore())
    expect(result.tileLayers).to.deep.equal([])
  })

  it('returns an empty tileLayers array when subject_viewer_config is missing', function () {
    const result = storeMapper(buildStore({
      workflows: {
        active: {
          configuration: { subject_viewer: 'geoMap' }
        }
      }
    }))
    expect(result.tileLayers).to.deep.equal([])
  })

  it('coerces tileLayers to an array when a real WorkflowConfiguration omits subject_viewer_config', function () {
    const configuration = WorkflowConfiguration.create({ subject_viewer: 'geoMap' })
    const result = storeMapper(buildStore({ workflows: { active: { configuration } } }))
    expect(Array.isArray(result.tileLayers)).to.equal(true)
    expect(result.tileLayers).to.deep.equal([])
  })

  it('returns an empty tileLayers array when no workflow is active', function () {
    const result = storeMapper(buildStore({ workflows: { active: undefined } }))
    expect(result.tileLayers).to.deep.equal([])
  })

  it('forwards overlay_layers from subject_viewer_config as the overlayLayers prop', function () {
    const overlayLayers = [
      {
        type: 'wfs',
        label: 'NHD Hydrography',
        url: 'https://hydro.nationalmap.gov/arcgis/services/nhd/MapServer/WFSServer',
        typeName: 'nhd:NHDFlowline',
        attributions: 'Source: U.S. Geological Survey, National Hydrography Dataset'
      },
      {
        type: 'geojson',
        label: 'Project area',
        url: 'https://example.org/static/project-area.geojson'
      }
    ]
    const store = buildStore({
      workflows: {
        active: {
          configuration: {
            subject_viewer: 'geoMap',
            subject_viewer_config: { overlay_layers: overlayLayers }
          }
        }
      }
    })
    const result = storeMapper(store)
    expect(result.overlayLayers).to.deep.equal(overlayLayers)
  })

  it('returns an empty overlayLayers array when subject_viewer_config has no overlay_layers', function () {
    const result = storeMapper(buildStore())
    expect(result.overlayLayers).to.deep.equal([])
  })

  it('returns an empty overlayLayers array when subject_viewer_config is missing', function () {
    const result = storeMapper(buildStore({
      workflows: {
        active: {
          configuration: { subject_viewer: 'geoMap' }
        }
      }
    }))
    expect(result.overlayLayers).to.deep.equal([])
  })

  it('returns an empty overlayLayers array when no workflow is active', function () {
    const result = storeMapper(buildStore({ workflows: { active: undefined } }))
    expect(result.overlayLayers).to.deep.equal([])
  })

  it('preserves the existing storeMapper outputs (subject, loadingState, activeStepTasks, latest)', function () {
    const subject = { id: 'subject-2', stepHistory: { latest: { foo: 'bar' } } }
    const activeStepTasks = [{ type: 'geoDrawing' }]
    const result = storeMapper(buildStore({
      subjects: { active: subject },
      subjectViewer: { loadingState: 'loading' },
      workflowSteps: { activeStepTasks }
    }))
    expect(result.subject).to.equal(subject)
    expect(result.loadingState).to.equal('loading')
    expect(result.activeStepTasks).to.equal(activeStepTasks)
    expect(result.latest).to.deep.equal({ foo: 'bar' })
  })
})

describe('Component > GeoMapViewerContainer > usePhotoGeoJSON', function () {
  const base = { type: 'application', url: 'https://example.org/base.json' }
  const photo = { type: 'application', url: 'https://example.org/photo.json' }
  const photoGeoJSON = { type: 'FeatureCollection', features: [], image: { url: 'https://example.org/p.tif' } }
  let realFetch

  beforeEach(function () { realFetch = globalThis.fetch })
  afterEach(function () { globalThis.fetch = realFetch })

  it('is not waiting when the subject has no photo', function () {
    const { result } = renderHook(() => usePhotoGeoJSON({ locations: [base] }))
    expect(result.current).to.deep.equal({ photo: null, waiting: false })
  })

  it('waits for the photo, then hands it over', async function () {
    let answer
    globalThis.fetch = () => new Promise((resolve) => { answer = resolve })
    const { result } = renderHook(() => usePhotoGeoJSON({ locations: [base, photo] }))
    expect(result.current.waiting).to.equal(true)
    answer({ json: () => Promise.resolve(photoGeoJSON) })
    await waitFor(() => expect(result.current).to.deep.equal({ photo: photoGeoJSON, waiting: false }))
  })

  it('stops waiting when the photo cannot be read, so the map still shows', async function () {
    globalThis.fetch = () => Promise.reject(new Error('offline'))
    const { result } = renderHook(() => usePhotoGeoJSON({ locations: [base, photo] }))
    await waitFor(() => expect(result.current).to.deep.equal({ photo: null, waiting: false }))
  })
})
