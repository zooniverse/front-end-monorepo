import { composeStory } from '@storybook/react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ScaleLine from 'ol/control/ScaleLine'
import BaseTileLayer from 'ol/layer/BaseTile'
import VectorLayer from 'ol/layer/Vector'
import { transformExtent } from 'ol/proj'
import GeoTIFF from 'ol/source/GeoTIFF'
import OSM from 'ol/source/OSM'
import TileWMS from 'ol/source/TileWMS'
import Meta, { Default, WithGeoDrawingTask, WithGeoDrawingLineStringTask, WithGeoDrawingPointCreationTask, WithoutGeoDrawingTask } from './GeoMapViewer.stories'
import GeoMapViewer from './GeoMapViewer'
import GeoDrawingTask from '@plugins/tasks/experimental/geoDrawing/task/models/GeoDrawingTask'

const DefaultStory = composeStory(Default, Meta)
const WithGeoDrawingTaskStory = composeStory(WithGeoDrawingTask, Meta)

describe('Component > GeoMapViewer', function () {
  describe('default map', function () {
    it('should show the map container', async function () {
      render(<DefaultStory />)
      await waitFor(() => {
        expect(screen.getByRole('region', { name: 'Interactive map' })).to.exist
      })
    })

    it('should not show the recenter button when geoJSON is undefined', async function () {
      render(<DefaultStory />)
      await waitFor(() => {
        expect(screen.getByRole('region', { name: 'Interactive map' })).to.exist
      })
      expect(screen.queryByRole('button', { name: 'Recenter to features' })).to.not.exist
    })

    it('should not show the reset button when geoJSON is undefined', async function () {
      render(<DefaultStory />)
      await waitFor(() => {
        expect(screen.getByRole('region', { name: 'Interactive map' })).to.exist
      })
      expect(screen.queryByRole('button', { name: 'Reset features to original position' })).to.not.exist
    })
  })

  describe('with GeoDrawingTask and geoJSON data', function () {
    it('should show the map container with geoJSON features', async function () {
      render(<WithGeoDrawingTaskStory />)
      
      await waitFor(() => {
        expect(screen.getByRole('region', { name: 'Interactive map' })).to.exist
      })
    })

    it('should add a vector layer when geoJSON is provided', async function () {
      render(<WithGeoDrawingTaskStory />)
      
      await waitFor(() => {
        const mapContainer = screen.getByRole('region', { name: 'Interactive map' })
        // OpenLayers creates viewport div when layers are added
        const viewport = mapContainer.querySelector('.ol-viewport')
        expect(viewport).to.exist
      })
    })

    it('should show the recenter button when geoJSON is provided', async function () {
      render(<WithGeoDrawingTaskStory />)
      
      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Recenter to features' })).to.exist
      })
    })

    it('should show the reset button when geoJSON is provided', async function () {
      render(<WithGeoDrawingTaskStory />)
      
      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Reset features to original position' })).to.exist
      })
    })

    it('should cleanup the map on unmount', async function () {
      const { unmount } = render(<WithGeoDrawingTaskStory />)
      
      await waitFor(() => {
        expect(screen.getByRole('region', { name: 'Interactive map' })).to.exist
      })

      unmount()
      
      expect(screen.queryByRole('region', { name: 'Interactive map' })).to.not.exist
    })
  })

  describe('configured tile layers', function () {
    const twoLayers = [
      { type: 'osm', label: 'OpenStreetMap' },
      { type: 'wms', label: 'imagery', url: 'https://example.org/wms', params: { LAYERS: 'foo' } }
    ]

    function baseLayers (map) {
      // basemap layers are tile layers (canvas or WebGL); the feature + selection layers are VectorLayers
      return map.getLayers().getArray().filter(layer => layer instanceof BaseTileLayer)
    }

    it('falls back to a single OSM base layer when no tile_layers are configured', async function () {
      let map = null
      render(<DefaultStory onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(map).to.exist)
      expect(baseLayers(map)).to.have.lengthOf(1)
    })

    it('builds only the active base layer, the first configured one by default', async function () {
      let map = null
      render(<DefaultStory tileLayers={twoLayers} onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(map).to.exist)
      await waitFor(() => expect(baseLayers(map)).to.have.lengthOf(1))
      expect(baseLayers(map)[0].getSource()).to.be.instanceOf(OSM)
    })

    it('builds the layer marked default instead of the first', async function () {
      const withDefault = [
        { type: 'osm', label: 'OpenStreetMap' },
        { type: 'wms', label: 'imagery', url: 'https://example.org/wms', params: { LAYERS: 'foo' }, default: true }
      ]
      let map = null
      render(<DefaultStory tileLayers={withDefault} onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(map).to.exist)
      await waitFor(() => expect(baseLayers(map)).to.have.lengthOf(1))
      expect(baseLayers(map)[0].getSource()).to.be.instanceOf(TileWMS)
    })

    it('does not build hidden COG layers, so they fetch nothing', async function () {
      const withCog = [
        { type: 'osm', label: 'OpenStreetMap' },
        { type: 'cog', label: 'Elevation', url: 'https://example.com/elevation/dem.tif' }
      ]
      let map = null
      render(<DefaultStory tileLayers={withCog} onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(map).to.exist)
      await waitFor(() => expect(baseLayers(map)).to.have.lengthOf(1))
      expect(baseLayers(map).some(layer => layer.getSource() instanceof GeoTIFF)).to.equal(false)
    })

    it('does not render the LayerControl when only one layer is configured', async function () {
      let map = null
      render(<DefaultStory tileLayers={[{ type: 'osm', label: 'OpenStreetMap' }]} onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(map).to.exist)
      expect(screen.queryByRole('tablist')).to.not.exist
    })
  })

  describe('layer switching (LayerControl)', function () {
    const twoLayers = [
      { type: 'osm', label: 'OpenStreetMap' },
      { type: 'wms', label: 'imagery', url: 'https://example.org/wms', params: { LAYERS: 'foo' } }
    ]

    function baseLayers (map) {
      return map.getLayers().getArray().filter(layer => layer instanceof BaseTileLayer)
    }

    it('renders a tab per configured layer when more than one is configured', async function () {
      let map = null
      render(<DefaultStory tileLayers={twoLayers} onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(map).to.exist)
      const tablist = screen.getByRole('tablist')
      expect(tablist.querySelectorAll('[role="tab"]')).to.have.lengthOf(2)
    })

    it('replaces the base layer with the selected one when a tab is clicked', async function () {
      const user = userEvent.setup()
      let map = null
      render(<DefaultStory tileLayers={twoLayers} onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(map).to.exist)
      await waitFor(() => expect(baseLayers(map)).to.have.lengthOf(1))
      const previous = baseLayers(map)[0]

      await user.click(screen.getByRole('tab', { name: 'imagery' }))
      await waitFor(() => expect(baseLayers(map)[0].getSource()).to.be.instanceOf(TileWMS))
      expect(baseLayers(map)).to.have.lengthOf(1)
      expect(previous.disposed).to.equal(true)
    })

    it('keeps the vector (features) layer visible across a layer switch', async function () {
      const user = userEvent.setup()
      let map = null
      render(<DefaultStory tileLayers={twoLayers} onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(map).to.exist)
      const vectorLayer = map.getLayers().getArray().slice(-1)[0]
      const featureCountBefore = vectorLayer.getSource()?.getFeatures().length ?? 0

      await user.click(screen.getByRole('tab', { name: 'imagery' }))

      expect(vectorLayer.getVisible()).to.equal(true)
      expect(vectorLayer.getSource()?.getFeatures().length ?? 0).to.equal(featureCountBefore)
    })
  })

  describe('subject-supplied point delete and replace', function () {
    const PointCreationStory = composeStory(WithGeoDrawingPointCreationTask, Meta)

    // jsdom gives the map no size, so OL keeps overlays hidden; assert on overlay position instead.
    function deleteOverlay(map) {
      return map?.getOverlays().getArray().find((overlay) => (
        overlay.getElement()?.querySelector('button[aria-label="Delete selected feature"]')
      ))
    }

    it('positions the delete affordance on the auto-selected subject point in a move-only task', async function () {
      let map = null
      render(<PointCreationStory min={0} max={0} seedSubjectPoint onMapReady={(olMap) => { map = olMap }} />)

      await waitFor(() => {
        expect(deleteOverlay(map)?.getPosition()).to.exist
      })
    })

    it('auto-selects the subject point when the tool allows creation but the seed already fills its max', async function () {
      let map = null
      render(<PointCreationStory min={0} max={1} seedSubjectPoint onMapReady={(olMap) => { map = olMap }} />)

      await waitFor(() => {
        expect(deleteOverlay(map)?.getPosition()).to.exist
      })
    })

    it('removes the subject point and clears the selection on delete', async function () {
      let map = null
      render(<PointCreationStory min={0} max={0} seedSubjectPoint onMapReady={(olMap) => { map = olMap }} />)

      let overlay
      await waitFor(() => {
        overlay = deleteOverlay(map)
        expect(overlay?.getPosition()).to.exist
      })
      fireEvent.click(overlay.getElement().querySelector('button'))

      await waitFor(() => {
        expect(window.__geoFeatureCount).to.equal(0)
      })
      expect(overlay.getPosition()).to.not.exist
    })

    it('hides the delete button when the selected feature is removed some other way, like Reset', async function () {
      let map = null
      render(<PointCreationStory min={0} max={0} seedSubjectPoint onMapReady={(olMap) => { map = olMap }} />)

      let overlay
      await waitFor(() => {
        overlay = deleteOverlay(map)
        expect(overlay?.getPosition()).to.exist
      })
      const featureSource = map.getLayers().getArray()
        .map((layer) => layer.getSource?.())
        .find((source) => source?.getFeatures?.().length > 0)
      featureSource.clear()

      await waitFor(() => expect(overlay.getPosition()).to.not.exist)
      expect(overlay.getElement().style.display).to.equal('none')
    })

    it('blocks point drawing while the seed occupies the only slot', async function () {
      let map = null
      render(<PointCreationStory min={0} max={1} seedSubjectPoint onMapReady={(olMap) => { map = olMap }} />)

      function activeDraws() {
        return map.getInteractions().getArray().filter((interaction) => (
          interaction.constructor.name === 'Draw' && interaction.getActive()
        ))
      }

      await waitFor(() => expect(map).to.exist)
      await waitFor(() => {
        const vectorSources = map.getLayers().getArray()
          .map((layer) => layer.getSource?.())
          .filter((layerSource) => layerSource?.getFeatures)
        expect(vectorSources.some((layerSource) => layerSource.getFeatures().length > 0)).to.equal(true)
      })
      expect(activeDraws()).to.have.lengthOf(0)
    })
  })

  describe('map projection', function () {
    const MCMURDO_DRY_VALLEYS = [162.5, -77.6]
    const polarSubject = {
      type: 'FeatureCollection',
      features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: MCMURDO_DRY_VALLEYS }, properties: {} }]
    }

    it('draws in Web Mercator when no projection is chosen', async function () {
      let map = null
      render(<DefaultStory onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(map).to.exist)
      expect(map.getView().getProjection().getCode()).to.equal('EPSG:3857')
    })

    it('draws in the chosen polar projection', async function () {
      let map = null
      render(<DefaultStory viewConfig={{ projection: 'EPSG:3031' }} onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(map).to.exist)
      expect(map.getView().getProjection().getCode()).to.equal('EPSG:3031')
    })

    it('tells the task which projection the map is drawn in', async function () {
      const updates = []
      const geoDrawingTask = { type: 'geoDrawing', tools: [], updateMapContext: (context) => updates.push(context) }
      render(<GeoMapViewer geoDrawingTask={geoDrawingTask} viewConfig={{ projection: 'EPSG:3031' }} />)
      await waitFor(() => expect(updates.some(context => context.viewProjection === 'EPSG:3031')).to.equal(true))
    })

    it('keeps annotations in longitude and latitude on a polar map', async function () {
      const collections = []
      let map = null
      render(
        <GeoMapViewer
          geoJSON={polarSubject}
          viewConfig={{ projection: 'EPSG:3031' }}
          onFeaturesChange={(collection) => collections.push(collection)}
          onMapReady={(olMap) => { map = olMap }}
        />
      )
      await waitFor(() => expect(map).to.exist)
      const source = map.getLayers().getArray().find(layer => layer instanceof VectorLayer).getSource()
      await waitFor(() => expect(source.getFeatures()).to.have.lengthOf(1))
      act(() => source.getFeatures()[0].changed())
      await waitFor(() => expect(collections).to.not.be.empty)
      const [longitude, latitude] = collections.at(-1).features[0].geometry.coordinates
      expect(longitude).to.be.closeTo(MCMURDO_DRY_VALLEYS[0], 1e-6)
      expect(latitude).to.be.closeTo(MCMURDO_DRY_VALLEYS[1], 1e-6)
    })
  })

  describe('workflow view settings', function () {
    const KNIFE_LAKE = [-91.05, 47.96, -90.97, 48.01]
    const viewConfig = { bbox: KNIFE_LAKE, zoom: 9, minZoom: 5, maxZoom: 15, rotation: 90 }
    const pointSubject = {
      type: 'FeatureCollection',
      features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: [-91.0125, 47.9847] }, properties: {} }]
    }

    async function renderMap (props) {
      let map = null
      render(<GeoMapViewer onMapReady={(olMap) => { map = olMap }} {...props} />)
      await waitFor(() => expect(map).to.exist)
      return map
    }

    it('opens the map with the view the workflow sets', async function () {
      const map = await renderMap({ geoJSON: pointSubject, viewConfig })
      await waitFor(() => expect(map.getView().getZoom()).to.equal(9))
      const view = map.getView()
      expect([view.getMinZoom(), view.getMaxZoom()]).to.deep.equal([5, 15])
      expect(view.getRotation()).to.be.closeTo(Math.PI / 2, 1e-9)
      const [west, south, east, north] = transformExtent(KNIFE_LAKE, 'EPSG:4326', 'EPSG:3857')
      expect(view.getCenter()[0]).to.be.within(west, east)
      expect(view.getCenter()[1]).to.be.within(south, north)
    })

    it('opens on the subject box when the subject has one, with the rest from the workflow', async function () {
      const bbox = [-90.60, 47.90, -90.50, 47.95]
      const map = await renderMap({ geoJSON: { ...pointSubject, bbox }, viewConfig })
      await waitFor(() => expect(map.getView().getZoom()).to.equal(9))
      const [west, , east] = transformExtent(bbox, 'EPSG:4326', 'EPSG:3857')
      expect(map.getView().getCenter()[0]).to.be.within(west, east)
    })

    it('returns to the subject box on Recenter when the subject has one', async function () {
      const bbox = [-90.60, 47.90, -90.50, 47.95]
      const map = await renderMap({ geoJSON: { ...pointSubject, bbox }, viewConfig })
      await waitFor(() => expect(map.getView().getZoom()).to.equal(9))
      const [west, south, east, north] = transformExtent(bbox, 'EPSG:4326', 'EPSG:3857')
      act(() => map.getView().setCenter([east, north]))
      fireEvent.click(screen.getByRole('button', { name: 'Recenter to features' }))
      expect(map.getView().getCenter()[0]).to.be.closeTo((west + east) / 2, 1)
      expect(map.getView().getCenter()[1]).to.be.closeTo((south + north) / 2, 1)
    })

    it('returns to the workflow view on Recenter', async function () {
      const map = await renderMap({ geoJSON: pointSubject, viewConfig })
      await waitFor(() => expect(map.getView().getZoom()).to.equal(9))
      act(() => {
        map.getView().setZoom(12)
        map.getView().setRotation(0)
      })
      fireEvent.click(screen.getByRole('button', { name: 'Recenter to features' }))
      expect(map.getView().getZoom()).to.equal(9)
      expect(map.getView().getRotation()).to.be.closeTo(Math.PI / 2, 1e-9)
    })

    it('opens as before when the workflow sets no view', async function () {
      const map = await renderMap({ geoJSON: pointSubject })
      await waitFor(() => expect(map.getView().getZoom()).to.be.above(0))
      const view = map.getView()
      expect([view.getMinZoom(), view.getMaxZoom(), view.getRotation()]).to.deep.equal([0, 28, 0])
    })
  })

  describe('subject view settings', function () {
    const KNIFE_LAKE = [-91.05, 47.96, -90.97, 48.01]
    const viewConfig = { bbox: KNIFE_LAKE, zoom: 9, minZoom: 5, maxZoom: 15, rotation: 90 }
    const pointSubject = {
      type: 'FeatureCollection',
      features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: [-91.0125, 47.9847] }, properties: {} }]
    }

    async function renderMap (props) {
      let map = null
      render(<GeoMapViewer onMapReady={(olMap) => { map = olMap }} {...props} />)
      await waitFor(() => expect(map).to.exist)
      return map
    }

    it('opens the map with the view the subject sets, over the workflow', async function () {
      const view = { zoom: 11, minZoom: 7, maxZoom: 13, rotation: 180 }
      const map = await renderMap({ geoJSON: { ...pointSubject, view }, viewConfig })
      await waitFor(() => expect(map.getView().getZoom()).to.equal(11))
      expect([map.getView().getMinZoom(), map.getView().getMaxZoom()]).to.deep.equal([7, 13])
      expect(map.getView().getRotation()).to.be.closeTo(Math.PI, 1e-9)
    })

    it('leaves the settings the subject does not name to the workflow', async function () {
      const map = await renderMap({ geoJSON: { ...pointSubject, view: { zoom: 11 } }, viewConfig })
      await waitFor(() => expect(map.getView().getZoom()).to.equal(11))
      expect([map.getView().getMinZoom(), map.getView().getMaxZoom()]).to.deep.equal([5, 15])
      expect(map.getView().getRotation()).to.be.closeTo(Math.PI / 2, 1e-9)
    })

    it('opens with the view the subject sets when the workflow sets none', async function () {
      const map = await renderMap({ geoJSON: { ...pointSubject, view: { zoom: 11, rotation: 180 } } })
      await waitFor(() => expect(map.getView().getZoom()).to.equal(11))
      expect(map.getView().getRotation()).to.be.closeTo(Math.PI, 1e-9)
    })

    it('draws the map in the projection the subject sets', async function () {
      const map = await renderMap({ geoJSON: { ...pointSubject, view: { projection: 'EPSG:3031' } }, viewConfig })
      expect(map.getView().getProjection().getCode()).to.equal('EPSG:3031')
    })

    it('returns to the subject view on Recenter', async function () {
      const map = await renderMap({ geoJSON: { ...pointSubject, view: { zoom: 11, rotation: 180 } }, viewConfig })
      await waitFor(() => expect(map.getView().getZoom()).to.equal(11))
      act(() => {
        map.getView().setZoom(8)
        map.getView().setRotation(0)
      })
      fireEvent.click(screen.getByRole('button', { name: 'Recenter to features' }))
      expect(map.getView().getZoom()).to.equal(11)
      expect(map.getView().getRotation()).to.be.closeTo(Math.PI, 1e-9)
    })
  })

  describe('workflow control settings', function () {
    const units = () => screen.queryByText('Units')
    const coordinateSearch = () => screen.queryByRole('textbox', { name: 'Coordinates' })

    it('shows the unit choice and the coordinate search when the workflow sets nothing', function () {
      render(<GeoMapViewer />)
      expect(units()).to.exist
      expect(coordinateSearch()).to.exist
    })

    it('hides the unit choice alone when the workflow turns it off', function () {
      render(<GeoMapViewer controls={{ units: false }} />)
      expect(units()).to.not.exist
      expect(coordinateSearch()).to.exist
    })

    it('hides the coordinate search alone when the workflow turns it off', function () {
      render(<GeoMapViewer controls={{ coordinateSearch: false }} />)
      expect(units()).to.exist
      expect(coordinateSearch()).to.not.exist
    })

    it('hides the measure button when it is turned off', function () {
      render(<GeoMapViewer controls={{ measure: false }} />)
      expect(screen.queryByRole('button', { name: 'Measure distance' })).to.not.exist
      expect(screen.getByRole('button', { name: 'Zoom in on subject' })).to.exist
    })

    it('removes the scale line when it is turned off', async function () {
      let map = null
      render(<GeoMapViewer controls={{ scale: false }} onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(map).to.exist)
      expect(map.getControls().getArray().some(control => control instanceof ScaleLine)).to.equal(false)
    })

    it('keeps the measure button and the scale line when nothing is turned off', async function () {
      let map = null
      render(<GeoMapViewer onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(map).to.exist)
      expect(screen.getByRole('button', { name: 'Measure distance' })).to.exist
      expect(map.getControls().getArray().some(control => control instanceof ScaleLine)).to.equal(true)
    })

    it('names the map for a screen reader with the label it is given', function () {
      render(<GeoMapViewer label='Image' />)
      expect(screen.getByRole('region', { name: 'Image' })).to.exist
    })

    it('hides both when the workflow turns both off', function () {
      render(<GeoMapViewer controls={{ units: false, coordinateSearch: false }} />)
      expect(units()).to.not.exist
      expect(coordinateSearch()).to.not.exist
    })
  })

  describe('hillshade lighting', function () {
    const layers = [
      { type: 'osm', label: 'OpenStreetMap' },
      { type: 'cog', label: 'Elevation', url: 'https://example.com/elevation/dem.tif', hillshade: true }
    ]

    function hillshadeLayer (map) {
      return map.getLayers().getArray().find(layer => layer.get('hillshade'))
    }

    const hillshadeFirst = [layers[1], layers[0]]

    function recordLighting (layer) {
      const updates = []
      const original = layer.updateStyleVariables.bind(layer)
      layer.updateStyleVariables = (variables) => { updates.push(variables); original(variables) }
      return updates
    }

    it('relights the hillshade layer when the lighting changes', async function () {
      let map = null
      const { rerender } = render(<DefaultStory tileLayers={hillshadeFirst} onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(hillshadeLayer(map)).to.exist)
      const updates = recordLighting(hillshadeLayer(map))
      rerender(<DefaultStory tileLayers={hillshadeFirst} lighting={{ azimuth: 90, elevation: 20, exaggeration: 2 }} />)
      await waitFor(() => expect(updates.at(-1)).to.deep.equal({ azimuth: 90, elevation: 20, exaggeration: 2 }))
    })

    it('keeps the default for any part of the lighting that is left out', async function () {
      let map = null
      const { rerender } = render(<DefaultStory tileLayers={hillshadeFirst} onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(hillshadeLayer(map)).to.exist)
      const updates = recordLighting(hillshadeLayer(map))
      rerender(<DefaultStory tileLayers={hillshadeFirst} lighting={{ azimuth: 90 }} />)
      await waitFor(() => expect(updates.at(-1)).to.deep.equal({ azimuth: 90, elevation: 45, exaggeration: 1 }))
    })

    it('shows no lighting controls to the volunteer', async function () {
      let map = null
      render(<DefaultStory tileLayers={hillshadeFirst} onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(hillshadeLayer(map)).to.exist)
      expect(screen.queryAllByRole('slider')).to.have.lengthOf(0)
    })
  })

  describe('subject extent for feedback', function () {
    it('reports the subject box the map first fits to, so feedback can open the same way', async function () {
      const bbox = [-91.05, 47.96, -90.97, 48.01]
      const updates = []
      const geoDrawingTask = { type: 'geoDrawing', tools: [], updateMapContext: (context) => updates.push(context) }
      render(
        <GeoMapViewer
          geoDrawingTask={geoDrawingTask}
          geoJSON={{ type: 'FeatureCollection', bbox, features: [] }}
        />
      )
      const expected = transformExtent(bbox, 'EPSG:4326', 'EPSG:3857')
      await waitFor(() => expect(updates.some(context => context.subjectExtent)).to.equal(true))
      expect(updates.find(context => context.subjectExtent).subjectExtent).to.deep.equal(expected)
    })
  })

  describe('zoom button limits', function () {
    it('disables zoom out at the minimum zoom and enables it again after zooming in', async function () {
      let map = null
      render(<DefaultStory onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(map).to.exist)
      const zoomOut = screen.getByRole('button', { name: 'Zoom out from subject' })

      act(() => map.getView().setZoom(map.getView().getMinZoom()))
      await waitFor(() => expect(zoomOut.disabled).to.equal(true))

      act(() => map.getView().setZoom(map.getView().getMinZoom() + 2))
      await waitFor(() => expect(zoomOut.disabled).to.equal(false))
    })

    it('disables zoom in at the maximum zoom', async function () {
      let map = null
      render(<DefaultStory onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(map).to.exist)
      const zoomIn = screen.getByRole('button', { name: 'Zoom in on subject' })

      act(() => map.getView().setZoom(map.getView().getMaxZoom()))
      await waitFor(() => expect(zoomIn.disabled).to.equal(true))
    })

    it('follows the view when the map swaps it for a constrained one', async function () {
      let map = null
      render(<DefaultStory onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(map).to.exist)
      const zoomOut = screen.getByRole('button', { name: 'Zoom out from subject' })

      const { View } = await import('ol')
      act(() => map.setView(new View({ center: [0, 0], zoom: 5, minZoom: 5 })))
      await waitFor(() => expect(zoomOut.disabled).to.equal(true))
    })
  })

  describe('measuring on a line workflow', function () {
    const LineStringStory = composeStory(WithGeoDrawingLineStringTask, Meta)

    function activeDrawInteractions (map) {
      return map.getInteractions().getArray()
        .filter((interaction) => interaction.constructor.name === 'Draw' && interaction.getActive())
    }

    it('stays in measure mode after Measure is pressed', async function () {
      const user = userEvent.setup()
      let map = null
      render(<LineStringStory onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(map).to.exist)

      const measureButton = screen.getByRole('button', { name: 'Measure distance' })
      await user.click(measureButton)
      await new Promise((resolve) => setTimeout(resolve, 50))
      expect(measureButton.getAttribute('aria-pressed')).to.equal('true')
    })

    it('draws only the measure line while measuring, never a feature line', async function () {
      const user = userEvent.setup()
      let map = null
      render(<LineStringStory onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(map).to.exist)
      await waitFor(() => expect(activeDrawInteractions(map)).to.have.lengthOf(1))
      const lineDraw = activeDrawInteractions(map)[0]

      await user.click(screen.getByRole('button', { name: 'Measure distance' }))
      await new Promise((resolve) => setTimeout(resolve, 50))
      const active = activeDrawInteractions(map)
      expect(active).to.have.lengthOf(1)
      expect(active[0]).to.not.equal(lineDraw)
    })

    it('leaves measure mode when the volunteer picks a different tool', async function () {
      const user = userEvent.setup()
      const geoDrawingTask = GeoDrawingTask.create({
        taskKey: 'T0',
        activeToolIndex: 0,
        tools: [
          { type: 'SegmentedLine', label: 'Segmented Line', color: '#E65252' },
          { type: 'SegmentedLine', label: 'Segmented Line 2', color: '#F1AE45' }
        ],
        type: 'geoDrawing'
      })
      let map = null
      render(<GeoMapViewer geoDrawingTask={geoDrawingTask} onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(map).to.exist)

      const measureButton = screen.getByRole('button', { name: 'Measure distance' })
      await user.click(measureButton)
      await new Promise((resolve) => setTimeout(resolve, 50))
      expect(measureButton.getAttribute('aria-pressed')).to.equal('true')
      act(() => geoDrawingTask.setActiveTool(1))
      await waitFor(() => expect(measureButton.getAttribute('aria-pressed')).to.equal('false'))
    })
  })

  describe('configured overlay layers', function () {
    const overlayDescriptors = [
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

    // overlay layers have url-loading sources; the features + selection layers do not
    function overlayLayers (map) {
      return map.getLayers().getArray().filter(layer => (
        layer instanceof VectorLayer && !!layer.getSource().getUrl()
      ))
    }

    it('declares overlayLayers in propTypes', function () {
      expect(GeoMapViewer.propTypes).to.have.property('overlayLayers')
    })

    it('builds no overlay layers when none are configured', async function () {
      let map = null
      render(<DefaultStory onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(map).to.exist)
      expect(overlayLayers(map)).to.have.lengthOf(0)
    })

    it('builds one overlay layer per descriptor, between the base layers and the features layer', async function () {
      let map = null
      render(<DefaultStory overlayLayers={overlayDescriptors} onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(map).to.exist)
      const overlays = overlayLayers(map)
      expect(overlays).to.have.lengthOf(2)

      await waitFor(() => expect(map.getLayers().item(0)).to.be.an.instanceOf(BaseTileLayer))
      const layers = map.getLayers().getArray()
      expect(layers[1]).to.equal(overlays[0])
      expect(layers[2]).to.equal(overlays[1])
      expect(layers[3]).to.be.an.instanceOf(VectorLayer)
      expect(layers[3].getSource().getUrl()).to.not.exist
    })

    it('scopes the Select interaction strictly to the features layer when overlays are configured', async function () {
      // Select keeps its layer scope as the private layerFilter_ fn
      let map = null
      render(
        <WithGeoDrawingTaskStory
          overlayLayers={overlayDescriptors}
          onMapReady={(olMap) => { map = olMap }}
        />
      )
      await waitFor(() => expect(map).to.exist)
      const select = map.getInteractions().getArray().find(i => i.constructor.name === 'Select')
      expect(select, 'Select interaction is registered').to.exist
      expect(select.layerFilter_, 'Select layerFilter_ is callable').to.be.a('function')

      const layers = map.getLayers().getArray()
      const overlays = overlayLayers(map)
      expect(overlays).to.have.lengthOf(2)
      const featuresLayer = layers.find(layer => (
        layer instanceof VectorLayer && !layer.getSource().getUrl()
      ))

      expect(select.layerFilter_(featuresLayer)).to.equal(true)
      overlays.forEach(overlay => expect(select.layerFilter_(overlay)).to.equal(false))
      expect(select.layerFilter_(layers[0])).to.equal(false)
    })

    it('renders an OverlayLayerControl checkbox per overlay when overlays are configured', async function () {
      let map = null
      render(<DefaultStory overlayLayers={overlayDescriptors} onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(map).to.exist)
      expect(screen.getByRole('group', { name: /overlay/i })).to.exist
      expect(screen.getByRole('checkbox', { name: /NHD Hydrography/i })).to.exist
      expect(screen.getByRole('checkbox', { name: /Project area/i })).to.exist
    })

    it('does not render the OverlayLayerControl when no overlays are configured', async function () {
      let map = null
      render(<DefaultStory onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(map).to.exist)
      expect(screen.queryByRole('group', { name: /overlay/i })).to.not.exist
    })

    it('toggling an overlay checkbox flips that VectorLayer visibility (and only that one)', async function () {
      const user = userEvent.setup()
      let map = null
      render(<DefaultStory overlayLayers={overlayDescriptors} onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(map).to.exist)
      const overlays = overlayLayers(map)
      expect(overlays.map(overlay => overlay.getVisible())).to.deep.equal([true, true])

      await user.click(screen.getByRole('checkbox', { name: /Project area/i }))
      expect(overlays.map(overlay => overlay.getVisible())).to.deep.equal([true, false])

      await user.click(screen.getByRole('checkbox', { name: /Project area/i }))
      expect(overlays.map(overlay => overlay.getVisible())).to.deep.equal([true, true])
    })

    it('filters incomplete overlay descriptors so half-edited Lab drafts do not crash the viewer', async function () {
      let map = null
      render(
        <DefaultStory
          overlayLayers={[
            { type: 'wfs' },
            { type: 'geojson' },
            {
              type: 'wfs',
              url: 'https://hydro.nationalmap.gov/arcgis/services/nhd/MapServer/WFSServer',
              typeName: 'nhd:NHDFlowline'
            }
          ]}
          onMapReady={(olMap) => { map = olMap }}
        />
      )
      await waitFor(() => expect(map).to.exist)
      expect(overlayLayers(map)).to.have.lengthOf(1)
    })
  })

  describe('without GeoDrawingTask but with geoJSON data', function () {
    it('should show the recenter button but not the reset button', async function () {
      const WithoutGeoDrawingTaskStory = composeStory(WithoutGeoDrawingTask, Meta)
      render(<WithoutGeoDrawingTaskStory />)
      
      await waitFor(() => {
        expect(screen.getByRole('region', { name: 'Interactive map' })).to.exist
      })

      expect(screen.getByRole('button', { name: 'Recenter to features' })).to.exist
      expect(screen.queryByRole('button', { name: 'Reset to original position' })).to.not.exist
    })
  })
})
