import { storeMapper } from './GeoMapViewerContainer'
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

  it('forwards view from a real WorkflowConfiguration as the viewConfig prop', function () {
    const view = { projection: 'EPSG:3031', bbox: [162, -77.8, 163, -77.5], zoom: 9, minZoom: 5, maxZoom: 15, rotation: 90 }
    const configuration = WorkflowConfiguration.create({
      subject_viewer: 'geoMap',
      subject_viewer_config: { view }
    })
    const result = storeMapper(buildStore({ workflows: { active: { configuration } } }))
    expect(result.viewConfig).to.deep.equal(view)
  })

  it('forwards controls from a real WorkflowConfiguration as the controls prop', function () {
    const controls = { units: false, coordinateSearch: false }
    const configuration = WorkflowConfiguration.create({
      subject_viewer: 'geoMap',
      subject_viewer_config: { controls }
    })
    const result = storeMapper(buildStore({ workflows: { active: { configuration } } }))
    expect(result.controls).to.deep.equal(controls)
  })

  it('leaves viewConfig undefined when the workflow sets no view', function () {
    expect(storeMapper(buildStore()).viewConfig).to.equal(undefined)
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
