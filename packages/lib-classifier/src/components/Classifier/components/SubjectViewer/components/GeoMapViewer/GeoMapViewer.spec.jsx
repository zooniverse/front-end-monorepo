import { composeStory } from '@storybook/react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import BaseTileLayer from 'ol/layer/BaseTile'
import VectorLayer from 'ol/layer/Vector'
import { transformExtent } from 'ol/proj'
import GeoTIFF from 'ol/source/GeoTIFF'
import OSM from 'ol/source/OSM'
import TileWMS from 'ol/source/TileWMS'
import Meta, { Default, SideBySide, WithGeoDrawingTask, WithGeoDrawingLineStringTask, WithGeoDrawingPointCreationTask, WithoutGeoDrawingTask } from './GeoMapViewer.stories'
import GeoMapViewer from './GeoMapViewer'
import GeoDrawingTask from '@plugins/tasks/experimental/geoDrawing/task/models/GeoDrawingTask'

const DefaultStory = composeStory(Default, Meta)
const SideBySideStory = composeStory(SideBySide, Meta)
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

  describe('air photo pane', function () {
    it('should not show an air photo pane when the subject has no photo', async function () {
      render(<DefaultStory />)
      await waitFor(() => {
        expect(screen.getByRole('region', { name: 'Interactive map' })).to.exist
      })
      expect(screen.queryByRole('region', { name: 'Air photo' })).to.not.exist
    })

    it('should show the air photo pane after the map when the photo GeoJSON has an image', async function () {
      render(<SideBySideStory />)
      await waitFor(() => {
        expect(screen.getByRole('region', { name: 'Air photo' })).to.exist
      })
      const [map, photo] = screen.getAllByRole('region')
      expect(map.getAttribute('aria-label')).to.equal('Interactive map')
      expect(photo.getAttribute('aria-label')).to.equal('Air photo')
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
        { type: 'cog', label: 'Elevation', url: 'https://example.com/elevation/dem.tif', hillshade: true }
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

  describe('view projection', function () {
    const antarcticPoint = {
      type: 'FeatureCollection',
      features: [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [162.5, -77.6] } }]
    }

    function featureCoordinates (map) {
      const vectorLayer = map.getLayers().getArray().find(layer => layer instanceof VectorLayer)
      return vectorLayer.getSource().getFeatures()[0].getGeometry().getCoordinates()
    }

    it('defaults to EPSG:3857', async function () {
      let map = null
      render(<DefaultStory onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(map).to.exist)
      expect(map.getView().getProjection().getCode()).to.equal('EPSG:3857')
    })

    it('uses the configured projection for the view', async function () {
      let map = null
      render(<DefaultStory projection='EPSG:3031' onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(map).to.exist)
      expect(map.getView().getProjection().getCode()).to.equal('EPSG:3031')
    })

    it('reads subject GeoJSON into the configured projection', async function () {
      let map = null
      render(<DefaultStory projection='EPSG:3031' geoJSON={antarcticPoint} onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(map).to.exist)
      await waitFor(() => expect(featureCoordinates(map)).to.have.lengthOf(2))
      const [x, y] = featureCoordinates(map)
      expect(x).to.be.greaterThan(0)
      expect(Math.hypot(x, y)).to.be.within(1.3e6, 1.45e6)
    })

    it('writes features back out as lon/lat', async function () {
      let map = null
      let emitted = null
      render(
        <DefaultStory
          projection='EPSG:3031'
          geoJSON={antarcticPoint}
          onFeaturesChange={(collection) => { emitted = collection }}
          onMapReady={(olMap) => { map = olMap }}
        />
      )
      await waitFor(() => expect(map).to.exist)
      await waitFor(() => expect(emitted?.features).to.have.lengthOf(1))
      const [lon, lat] = emitted.features[0].geometry.coordinates
      expect(lon).to.be.closeTo(162.5, 1e-6)
      expect(lat).to.be.closeTo(-77.6, 1e-6)
    })

    it('reports the view projection to the geoDrawing task', async function () {
      let map = null
      const updates = []
      const geoDrawingTask = { type: 'geoDrawing', tools: [], updateMapContext: (context) => updates.push(context) }
      render(<DefaultStory projection='EPSG:3031' geoDrawingTask={geoDrawingTask} onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(map).to.exist)
      await waitFor(() => expect(updates.some(context => context.viewProjection === 'EPSG:3031')).to.equal(true))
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

    function watchLighting (map) {
      const updates = []
      const layer = hillshadeLayer(map)
      const original = layer.updateStyleVariables.bind(layer)
      layer.updateStyleVariables = (variables) => { updates.push(variables); original(variables) }
      return updates
    }

    it('never shows lighting sliders, even while the hillshade layer is active', async function () {
      let map = null
      render(<DefaultStory tileLayers={layers} onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(map).to.exist)
      fireEvent.click(screen.getByRole('tab', { name: 'Elevation' }))
      await waitFor(() => expect(hillshadeLayer(map)).to.exist)
      expect(screen.queryByRole('slider', { name: /sun azimuth/i })).to.not.exist
      expect(screen.queryByRole('slider', { name: /sun elevation/i })).to.not.exist
      expect(screen.queryByRole('slider', { name: /exaggeration/i })).to.not.exist
    })

    it("lights the hillshade layer with the sun of the subject's time", async function () {
      let map = null
      const geoJSON = {
        type: 'FeatureCollection',
        features: [],
        bbox: [162.31, -77.74, 162.53, -77.69],
        lighting: { time: '2014-12-12T02:30:00.000Z' }
      }
      const { rerender } = render(<DefaultStory tileLayers={[layers[1]]} onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(hillshadeLayer(map)).to.exist)
      const updates = watchLighting(map)
      rerender(<DefaultStory geoJSON={geoJSON} tileLayers={[layers[1]]} onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(updates.some(variables => Math.abs(variables.elevation - 34.39) < 0.05)).to.equal(true))
    })
  })

  describe('workflow settings', function () {
    async function renderWith (props) {
      let map = null
      render(<DefaultStory {...props} onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(map).to.exist)
      return map
    }

    it('shows the units select, coordinate search and measure button when the workflow says nothing', async function () {
      await renderWith({})
      expect(document.querySelector('#unit-select')).to.exist
      expect(screen.getByRole('textbox', { name: 'Coordinates' })).to.exist
      expect(screen.getByRole('button', { name: 'Measure distance' })).to.exist
    })

    it('hides the units select when controls.units is false', async function () {
      await renderWith({ controls: { units: false } })
      expect(document.querySelector('#unit-select')).to.not.exist
    })

    it('starts the units select on controls.defaultUnit', async function () {
      await renderWith({ controls: { defaultUnit: 'miles' } })
      expect(screen.getByDisplayValue('miles')).to.exist
    })

    it('ignores a controls.defaultUnit it does not know', async function () {
      await renderWith({ controls: { defaultUnit: 'furlongs' } })
      expect(screen.getByDisplayValue('meters')).to.exist
    })

    it('hides the coordinate search when controls.coordinateSearch is false', async function () {
      await renderWith({ controls: { coordinateSearch: false } })
      expect(screen.queryByRole('textbox', { name: 'Coordinates' })).to.not.exist
    })

    it('hides the measure button when controls.measure is false', async function () {
      await renderWith({ controls: { measure: false } })
      expect(screen.queryByRole('button', { name: 'Measure distance' })).to.not.exist
    })

    it('labels the map pane with paneLabels.map', async function () {
      await renderWith({ paneLabels: { map: 'Satellite map' } })
      expect(screen.getByText('Satellite map')).to.exist
    })

    it('labels the photo pane with paneLabels.photo', async function () {
      let map = null
      render(<SideBySideStory paneLabels={{ photo: 'Air photo 1957' }} onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(map).to.exist)
      expect(screen.getByText('Air photo 1957')).to.exist
    })

    it('shows no pane label when none is set', async function () {
      await renderWith({ paneLabels: { map: '  ' } })
      expect(document.querySelector('[data-testid="pane-label"]')).to.not.exist
    })
  })

  describe('resizable split between map and photo', function () {
    const PHOTO = SideBySide.args.photoGeoJSON

    async function renderSplit (props = {}) {
      let map = null
      const result = render(<SideBySideStory {...props} onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(map).to.exist)
      return result
    }

    const divider = () => screen.getByRole('separator', { name: 'Resize the map and photo' })

    it('has no divider when the subject has no photo', async function () {
      let map = null
      render(<DefaultStory onMapReady={(olMap) => { map = olMap }} />)
      await waitFor(() => expect(map).to.exist)
      expect(screen.queryByRole('separator', { name: 'Resize the map and photo' })).to.not.exist
    })

    it('splits the map and photo 50 / 50 when the workflow says nothing', async function () {
      await renderSplit()
      expect(divider().getAttribute('aria-valuenow')).to.equal('50')
    })

    it('starts at the workflow split', async function () {
      await renderSplit({ split: 30 })
      expect(divider().getAttribute('aria-valuenow')).to.equal('30')
    })

    it('keeps each pane at least a quarter of the width', async function () {
      await renderSplit({ split: 90 })
      expect(divider().getAttribute('aria-valuenow')).to.equal('75')
    })

    it('moves 5 at a time with the arrow keys', async function () {
      await renderSplit()
      fireEvent.keyDown(divider(), { key: 'ArrowRight' })
      expect(divider().getAttribute('aria-valuenow')).to.equal('55')
      fireEvent.keyDown(divider(), { key: 'ArrowLeft' })
      fireEvent.keyDown(divider(), { key: 'ArrowLeft' })
      expect(divider().getAttribute('aria-valuenow')).to.equal('45')
    })

    it('follows a drag across the panes', async function () {
      await renderSplit()
      const panes = divider().parentElement
      panes.getBoundingClientRect = () => ({ left: 100, width: 1000, top: 0, height: 500, right: 1100, bottom: 500 })
      fireEvent.pointerDown(divider(), { clientX: 600, pointerId: 1 })
      fireEvent.pointerMove(divider(), { clientX: 800, pointerId: 1 })
      fireEvent.pointerUp(divider(), { clientX: 800, pointerId: 1 })
      expect(divider().getAttribute('aria-valuenow')).to.equal('70')
    })

    it('goes back to the workflow split on a double click', async function () {
      await renderSplit({ split: 40 })
      fireEvent.keyDown(divider(), { key: 'ArrowRight' })
      fireEvent.doubleClick(divider())
      expect(divider().getAttribute('aria-valuenow')).to.equal('40')
    })

    it('goes back to the workflow split for the next subject', async function () {
      const { rerender } = await renderSplit()
      fireEvent.keyDown(divider(), { key: 'ArrowRight' })
      expect(divider().getAttribute('aria-valuenow')).to.equal('55')
      const nextPhoto = { ...PHOTO, image: { ...PHOTO.image, url: 'https://example.org/next-photo.tif' } }
      rerender(<SideBySideStory photoGeoJSON={nextPhoto} />)
      await waitFor(() => expect(divider().getAttribute('aria-valuenow')).to.equal('50'))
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
