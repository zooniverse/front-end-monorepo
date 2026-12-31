import { render, screen } from '@testing-library/react'
import { GeoMapPanes, imageViewerProps, storeMapper } from './GeoMapViewerContainer'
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

  it('forwards panel_labels from a real WorkflowConfiguration as the panelLabels prop', function () {
    const panelLabels = { map: 'Basemap', image: 'Air photo' }
    const configuration = WorkflowConfiguration.create({
      subject_viewer: 'geoMap',
      subject_viewer_config: { panel_labels: panelLabels }
    })
    const result = storeMapper(buildStore({ workflows: { active: { configuration } } }))
    expect(result.panelLabels).to.deep.equal(panelLabels)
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

describe('Component > GeoMapViewerContainer > imageViewerProps', function () {
  const image = { url: 'https://foo.bar/image.tif', width: 2048, height: 1024 }

  it('shows the image as the one base layer of a map viewer', function () {
    expect(imageViewerProps(image).tileLayers).to.deep.equal([{ type: 'cog', url: image.url }])
  })

  it('measures the image in its own pixels', function () {
    const { projection } = imageViewerProps(image).viewConfig
    expect(projection.getUnits()).to.equal('pixels')
    expect(projection.getExtent()).to.deep.equal([0, 0, 2048, 1024])
  })

  it('has nothing to show without the image address and size', function () {
    expect(imageViewerProps(undefined)).to.equal(null)
    expect(imageViewerProps({ url: image.url })).to.equal(null)
    expect(imageViewerProps({ width: 2048, height: 1024 })).to.equal(null)
  })
})

describe('Component > GeoMapViewerContainer > GeoMapPanes', function () {
  const geoJSON = { type: 'FeatureCollection', features: [] }
  const georeferenceImage = { url: 'https://foo.bar/image.tif', width: 2048, height: 1024 }
  const regions = () => screen.getAllByRole('region').map(region => region.getAttribute('aria-label'))
  const panelLabels = () => screen.getAllByTestId('geomap-panel-label').map(label => label.textContent)

  it('shows the single map for a subject with no image to georeference', function () {
    render(<GeoMapPanes geoJSON={geoJSON} />)
    expect(regions()).to.deep.equal(['Interactive map'])
  })

  it('shows the map and the image, in that order, for a subject with an image to georeference', function () {
    render(<GeoMapPanes geoJSON={{ ...geoJSON, georeference_image: georeferenceImage }} />)
    expect(regions()).to.deep.equal(['Interactive map', 'Image'])
  })

  it('gives the image its own zoom buttons and none of the map-only controls', function () {
    render(<GeoMapPanes geoJSON={{ ...geoJSON, georeference_image: georeferenceImage }} />)
    expect(screen.getAllByRole('button', { name: 'Zoom in on subject' })).to.have.lengthOf(2)
    expect(screen.getAllByRole('button', { name: 'Measure distance' })).to.have.lengthOf(1)
    expect(screen.getAllByText('Units')).to.have.lengthOf(1)
  })

  it('shows no panel label on the single map', function () {
    render(<GeoMapPanes geoJSON={geoJSON} />)
    expect(screen.queryByTestId('geomap-panel-label')).to.equal(null)
  })

  it('labels the two panels Map and Image by default', function () {
    render(<GeoMapPanes geoJSON={{ ...geoJSON, georeference_image: georeferenceImage }} />)
    expect(panelLabels()).to.deep.equal(['Map', 'Image'])
  })

  it('labels the panels with the names the workflow sets', function () {
    render(
      <GeoMapPanes
        geoJSON={{ ...geoJSON, georeference_image: georeferenceImage }}
        panelLabels={{ map: 'Basemap', image: 'Air photo' }}
      />
    )
    expect(panelLabels()).to.deep.equal(['Basemap', 'Air photo'])
    expect(regions()).to.deep.equal(['Interactive map', 'Air photo'])
  })

  it('keeps the default for a name the workflow leaves blank', function () {
    render(
      <GeoMapPanes
        geoJSON={{ ...geoJSON, georeference_image: georeferenceImage }}
        panelLabels={{ map: '  ', image: null }}
      />
    )
    expect(panelLabels()).to.deep.equal(['Map', 'Image'])
  })
})
