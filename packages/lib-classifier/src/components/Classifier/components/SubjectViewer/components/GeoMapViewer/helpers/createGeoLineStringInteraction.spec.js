import { Map, View, Feature } from 'ol'
import LineStringGeom from 'ol/geom/LineString'
import PointGeom from 'ol/geom/Point'
import PolygonGeom from 'ol/geom/Polygon'
import { Select } from 'ol/interaction'
import VectorSource from 'ol/source/Vector'
import VectorLayer from 'ol/layer/Vector'
import createGeoLineStringInteraction, { buildSketchStyleFn } from './createGeoLineStringInteraction'

function buildMap(source) {
  const layer = new VectorLayer({ source })
  const map = new Map({
    layers: [layer],
    view: new View({ center: [0, 0], zoom: 1 })
  })
  return { map, layer }
}

describe('helpers > createGeoLineStringInteraction', function () {
  let source, map, geoDrawingTask, selectInteraction

  beforeEach(function () {
    source = new VectorSource()
    const built = buildMap(source)
    map = built.map
    geoDrawingTask = { activeToolIndex: 0 }
    selectInteraction = new Select({ layers: [built.layer] })
    map.addInteraction(selectInteraction)
  })

  afterEach(function () {
    map.setTarget(undefined)
  })

  it('returns a closure with setActive and destroy', function () {
    const interaction = createGeoLineStringInteraction({ map, source, geoDrawingTask, selectInteraction })
    expect(interaction).to.have.property('setActive').that.is.a('function')
    expect(interaction).to.have.property('destroy').that.is.a('function')
    interaction.destroy()
  })

  it('starts inactive', function () {
    const interaction = createGeoLineStringInteraction({ map, source, geoDrawingTask, selectInteraction })
    const drawInteraction = map.getInteractions().getArray().find(i => i.constructor.name === 'Draw')
    expect(drawInteraction).to.exist
    expect(drawInteraction.getActive()).to.equal(false)
    interaction.destroy()
  })

  it('setActive(true) activates the underlying Draw', function () {
    const interaction = createGeoLineStringInteraction({ map, source, geoDrawingTask, selectInteraction })
    interaction.setActive(true)
    const drawInteraction = map.getInteractions().getArray().find(i => i.constructor.name === 'Draw')
    expect(drawInteraction.getActive()).to.equal(true)
    interaction.destroy()
  })

  it('tags new features with toolIndex on drawend', function () {
    const interaction = createGeoLineStringInteraction({ map, source, geoDrawingTask: { activeToolIndex: 2 }, selectInteraction })
    const drawInteraction = map.getInteractions().getArray().find(i => i.constructor.name === 'Draw')

    const feature = new Feature({ geometry: new LineStringGeom([[0, 0], [10, 10]]) })
    drawInteraction.dispatchEvent({ type: 'drawend', feature })

    expect(feature.get('toolIndex')).to.equal(2)
    interaction.destroy()
  })

  it('tags new features with the active map layer', function () {
    const task = { activeToolIndex: 0, mapContext: { activeLayerIndex: 1, viewportBbox: null } }
    const interaction = createGeoLineStringInteraction({ map, source, geoDrawingTask: task, selectInteraction })
    const drawInteraction = map.getInteractions().getArray().find(i => i.constructor.name === 'Draw')

    const feature = new Feature({ geometry: new LineStringGeom([[0, 0], [10, 10]]) })
    drawInteraction.dispatchEvent({ type: 'drawstart' })
    drawInteraction.dispatchEvent({ type: 'drawend', feature })

    expect(feature.get('layer')).to.equal(1)
    interaction.destroy()
  })

  it('captures the layer at drawstart; a mid-draw layer switch does not change the stamp', function () {
    const task = { activeToolIndex: 0, mapContext: { activeLayerIndex: 0, viewportBbox: null } }
    const interaction = createGeoLineStringInteraction({ map, source, geoDrawingTask: task, selectInteraction })
    const drawInteraction = map.getInteractions().getArray().find(i => i.constructor.name === 'Draw')

    drawInteraction.dispatchEvent({ type: 'drawstart' })
    task.mapContext = { activeLayerIndex: 2, viewportBbox: null }
    const feature = new Feature({ geometry: new LineStringGeom([[0, 0], [10, 10]]) })
    drawInteraction.dispatchEvent({ type: 'drawend', feature })

    expect(feature.get('layer')).to.equal(0)
    interaction.destroy()
  })

  it('re-captures the layer on each drawstart after an aborted sketch', function () {
    const task = { activeToolIndex: 0, mapContext: { activeLayerIndex: 0, viewportBbox: null } }
    const interaction = createGeoLineStringInteraction({ map, source, geoDrawingTask: task, selectInteraction })
    const drawInteraction = map.getInteractions().getArray().find(i => i.constructor.name === 'Draw')

    drawInteraction.dispatchEvent({ type: 'drawstart' })
    drawInteraction.dispatchEvent({ type: 'drawabort' })

    task.mapContext = { activeLayerIndex: 2, viewportBbox: null }
    drawInteraction.dispatchEvent({ type: 'drawstart' })
    const feature = new Feature({ geometry: new LineStringGeom([[0, 0], [10, 10]]) })
    drawInteraction.dispatchEvent({ type: 'drawend', feature })

    expect(feature.get('layer')).to.equal(2)
    interaction.destroy()
  })

  it('dispatches select on the new feature after drawend (microtask)', async function () {
    const interaction = createGeoLineStringInteraction({ map, source, geoDrawingTask, selectInteraction })
    const drawInteraction = map.getInteractions().getArray().find(i => i.constructor.name === 'Draw')

    const feature = new Feature({ geometry: new LineStringGeom([[0, 0], [10, 10]]) })
    source.addFeature(feature)

    let selectedFeatures
    selectInteraction.on('select', (event) => { selectedFeatures = event.selected })

    drawInteraction.dispatchEvent({ type: 'drawend', feature })

    await Promise.resolve()

    expect(selectedFeatures).to.have.length(1)
    expect(selectedFeatures[0]).to.equal(feature)
    interaction.destroy()
  })

  it('refuses to activate when source already holds activeTool.max LineStrings for the active tool', function () {
    const f1 = new Feature({ geometry: new LineStringGeom([[0, 0], [1, 1]]) })
    f1.set('toolIndex', 0)
    const f2 = new Feature({ geometry: new LineStringGeom([[2, 2], [3, 3]]) })
    f2.set('toolIndex', 0)
    source.addFeature(f1)
    source.addFeature(f2)

    const taskWithCap = { activeToolIndex: 0, activeTool: { type: 'SegmentedLine', max: 2 } }
    const interaction = createGeoLineStringInteraction({ map, source, geoDrawingTask: taskWithCap, selectInteraction })

    interaction.setActive(true)

    const drawInteraction = map.getInteractions().getArray().find(i => i.constructor.name === 'Draw')
    expect(drawInteraction.getActive()).to.equal(false)
    interaction.destroy()
  })

  it('deactivates after drawend brings the count to activeTool.max', function () {
    const taskWithCap = { activeToolIndex: 0, activeTool: { type: 'SegmentedLine', max: 1 } }
    const interaction = createGeoLineStringInteraction({ map, source, geoDrawingTask: taskWithCap, selectInteraction })
    interaction.setActive(true)

    const drawInteraction = map.getInteractions().getArray().find(i => i.constructor.name === 'Draw')
    expect(drawInteraction.getActive()).to.equal(true)

    const feature = new Feature({ geometry: new LineStringGeom([[0, 0], [10, 10]]) })
    drawInteraction.dispatchEvent({ type: 'drawend', feature })

    expect(drawInteraction.getActive()).to.equal(false)
    interaction.destroy()
  })

  it('keeps Draw active when the in-flight feature does not yet hit activeTool.max', function () {
    const f1 = new Feature({ geometry: new LineStringGeom([[0, 0], [1, 1]]) })
    f1.set('toolIndex', 0)
    source.addFeature(f1)
    const taskWithCap = { activeToolIndex: 0, activeTool: { type: 'SegmentedLine', max: 3 } }
    const interaction = createGeoLineStringInteraction({ map, source, geoDrawingTask: taskWithCap, selectInteraction })
    interaction.setActive(true)

    const drawInteraction = map.getInteractions().getArray().find(i => i.constructor.name === 'Draw')
    const feature = new Feature({ geometry: new LineStringGeom([[2, 2], [3, 3]]) })
    drawInteraction.dispatchEvent({ type: 'drawend', feature })

    expect(drawInteraction.getActive()).to.equal(true)
    interaction.destroy()
  })

  it('exposes isCapped() reflecting whether the active tool has hit its max', function () {
    const taskWithCap = { activeToolIndex: 0, activeTool: { type: 'SegmentedLine', max: 2 } }
    const interaction = createGeoLineStringInteraction({ map, source, geoDrawingTask: taskWithCap, selectInteraction })

    expect(interaction.isCapped()).to.equal(false)
    const f1 = new Feature({ geometry: new LineStringGeom([[0, 0], [1, 1]]) })
    f1.set('toolIndex', 0)
    source.addFeature(f1)
    expect(interaction.isCapped()).to.equal(false)
    const f2 = new Feature({ geometry: new LineStringGeom([[2, 2], [3, 3]]) })
    f2.set('toolIndex', 0)
    source.addFeature(f2)
    expect(interaction.isCapped()).to.equal(true)
    interaction.destroy()
  })

  it('isCapped() returns false when no max is configured', function () {
    const interaction = createGeoLineStringInteraction({ map, source, geoDrawingTask, selectInteraction })
    source.addFeature(new Feature({ geometry: new LineStringGeom([[0, 0], [1, 1]]) }))
    source.addFeature(new Feature({ geometry: new LineStringGeom([[2, 2], [3, 3]]) }))
    expect(interaction.isCapped()).to.equal(false)
    interaction.destroy()
  })

  it('isCapped() considers only the active tool — features tagged for another tool do not count', function () {
    const f1 = new Feature({ geometry: new LineStringGeom([[0, 0], [1, 1]]) })
    f1.set('toolIndex', 1)
    const f2 = new Feature({ geometry: new LineStringGeom([[2, 2], [3, 3]]) })
    f2.set('toolIndex', 1)
    source.addFeature(f1)
    source.addFeature(f2)

    const taskWithCap = { activeToolIndex: 0, activeTool: { type: 'SegmentedLine', max: 2 } }
    const interaction = createGeoLineStringInteraction({ map, source, geoDrawingTask: taskWithCap, selectInteraction })

    expect(interaction.isCapped()).to.equal(false)
    interaction.destroy()
  })

  it('destroy() removes the Draw from the map', function () {
    const interaction = createGeoLineStringInteraction({ map, source, geoDrawingTask, selectInteraction })
    expect(map.getInteractions().getArray().some(i => i.constructor.name === 'Draw')).to.equal(true)
    interaction.destroy()
    expect(map.getInteractions().getArray().some(i => i.constructor.name === 'Draw')).to.equal(false)
  })

  it('tracks isDrawing across drawstart / drawend / drawabort', function () {
    const interaction = createGeoLineStringInteraction({ map, source, geoDrawingTask, selectInteraction })
    const drawInteraction = map.getInteractions().getArray().find(i => i.constructor.name === 'Draw')

    expect(interaction.isDrawing()).to.equal(false)

    drawInteraction.dispatchEvent({ type: 'drawstart' })
    expect(interaction.isDrawing()).to.equal(true)

    const feature = new Feature({ geometry: new LineStringGeom([[0, 0], [10, 10]]) })
    drawInteraction.dispatchEvent({ type: 'drawend', feature })
    expect(interaction.isDrawing()).to.equal(false)

    drawInteraction.dispatchEvent({ type: 'drawstart' })
    expect(interaction.isDrawing()).to.equal(true)
    drawInteraction.dispatchEvent({ type: 'drawabort' })
    expect(interaction.isDrawing()).to.equal(false)

    interaction.destroy()
  })

  it('setActive(false) resets isDrawing even if no drawend fires', function () {
    const interaction = createGeoLineStringInteraction({ map, source, geoDrawingTask, selectInteraction })
    const drawInteraction = map.getInteractions().getArray().find(i => i.constructor.name === 'Draw')

    drawInteraction.dispatchEvent({ type: 'drawstart' })
    expect(interaction.isDrawing()).to.equal(true)

    interaction.setActive(false)
    expect(interaction.isDrawing()).to.equal(false)

    interaction.destroy()
  })

  describe('buildSketchStyleFn - suppresses the sketch-point preview when hovering an existing feature without an in-progress sketch', function () {
    let featuresLayer, originalHasFeatureAtPixel, originalGetPixelFromCoordinate

    beforeEach(function () {
      featuresLayer = map.getLayers().getArray().find(layer => layer.getSource() === source)
      originalHasFeatureAtPixel = map.hasFeatureAtPixel.bind(map)
      originalGetPixelFromCoordinate = map.getPixelFromCoordinate.bind(map)
      map.getPixelFromCoordinate = () => [100, 100]
    })

    afterEach(function () {
      map.hasFeatureAtPixel = originalHasFeatureAtPixel
      map.getPixelFromCoordinate = originalGetPixelFromCoordinate
    })

    it('returns null for the sketch point when not drawing and the cursor is over a feature on featuresLayer', function () {
      map.hasFeatureAtPixel = () => true
      const styleFn = buildSketchStyleFn({ map, featuresLayer, getIsDrawing: () => false })
      const sketchPoint = new Feature({ geometry: new PointGeom([5, 5]) })
      expect(styleFn(sketchPoint)).to.equal(null)
    })

    it('returns the default Point style when not drawing and the cursor is NOT over a feature', function () {
      map.hasFeatureAtPixel = () => false
      const styleFn = buildSketchStyleFn({ map, featuresLayer, getIsDrawing: () => false })
      const sketchPoint = new Feature({ geometry: new PointGeom([5, 5]) })
      const result = styleFn(sketchPoint)
      expect(result).to.not.equal(null)
      expect(result).to.not.equal(undefined)
    })

    it('returns the default style mid-sketch even when the cursor is over a feature (mid-sketch always shows the preview)', function () {
      map.hasFeatureAtPixel = () => true
      const styleFn = buildSketchStyleFn({ map, featuresLayer, getIsDrawing: () => true })
      const sketchPoint = new Feature({ geometry: new PointGeom([5, 5]) })
      const result = styleFn(sketchPoint)
      expect(result).to.not.equal(null)
      expect(result).to.not.equal(undefined)
    })
  })

  describe('freehand mode', function () {
    const drawOf = () => map.getInteractions().getArray().find(i => i.constructor.name === 'Draw')
    // A press with the main button at a map coordinate, the shape OL hands an interaction.
    const pressAt = coordinate => ({ coordinate, pixel: [10, 10], originalEvent: { pointerId: 1, isPrimary: true, button: 0, pointerType: 'mouse' } })

    function freehandTool (overrides = {}) {
      return { activeToolIndex: 0, activeTool: { type: 'SegmentedLine', freehand: true, ...overrides } }
    }

    it('draws by dragging when the tool is freehand: a press inside the subject starts a freehand line', function () {
      map.set('subjectExtent', [-100, -100, 100, 100])
      const interaction = createGeoLineStringInteraction({ map, source, geoDrawingTask: freehandTool(), selectInteraction })
      expect(drawOf().freehandCondition_(pressAt([0, 0]))).to.equal(true)
      interaction.destroy()
    })

    it('starts no freehand line outside the subject', function () {
      map.set('subjectExtent', [-100, -100, 100, 100])
      const interaction = createGeoLineStringInteraction({ map, source, geoDrawingTask: freehandTool(), selectInteraction })
      expect(drawOf().freehandCondition_(pressAt([500, 500]))).to.equal(false)
      interaction.destroy()
    })

    it('ignores the points-per-line bounds, since dragging sets the points', function () {
      const interaction = createGeoLineStringInteraction({
        map, source, geoDrawingTask: freehandTool({ min_vertices: 5, max_vertices: 99 }), selectInteraction
      })
      expect(drawOf().minPoints_).to.equal(2)
      expect(drawOf().maxPoints_).to.equal(Infinity)
      interaction.destroy()
    })

    it('keeps click-by-click drawing, with its bounds, when the tool is not freehand', function () {
      const interaction = createGeoLineStringInteraction({
        map, source, geoDrawingTask: { activeToolIndex: 0, activeTool: { type: 'SegmentedLine', min_vertices: 5, max_vertices: 99 } }, selectInteraction
      })
      expect(drawOf().minPoints_).to.equal(5)
      expect(drawOf().maxPoints_).to.equal(99)
      expect(drawOf().freehandCondition_(pressAt([0, 0]))).to.equal(false)
      interaction.destroy()
    })
  })

  describe('polygon tool', function () {
    const drawOf = () => map.getInteractions().getArray().find(i => i.constructor.name === 'Draw')
    const polygonTask = (overrides = {}) => ({ activeToolIndex: 0, activeTool: { type: 'Polygon', min_vertices: 3, ...overrides } })

    it('draws a closed area when the active tool is a Polygon', function () {
      const interaction = createGeoLineStringInteraction({ map, source, geoDrawingTask: polygonTask(), selectInteraction })
      expect(drawOf().type_).to.equal('Polygon')
      expect(drawOf().minPoints_).to.equal(3)
      interaction.destroy()
    })

    it('still draws an open line when the active tool is a SegmentedLine', function () {
      const interaction = createGeoLineStringInteraction({
        map, source, geoDrawingTask: { activeToolIndex: 0, activeTool: { type: 'SegmentedLine' } }, selectInteraction
      })
      expect(drawOf().type_).to.equal('LineString')
      interaction.destroy()
    })

    it('forwards the points-per-area bounds', function () {
      const interaction = createGeoLineStringInteraction({
        map, source, geoDrawingTask: polygonTask({ min_vertices: 4, max_vertices: 9 }), selectInteraction
      })
      expect(drawOf().minPoints_).to.equal(4)
      expect(drawOf().maxPoints_).to.equal(9)
      interaction.destroy()
    })

    it('stops at the tool\'s maximum number of areas, counting only that tool\'s polygons', function () {
      const ring = [[[0, 0], [10, 0], [10, 10], [0, 0]]]
      source.addFeature(new Feature({ geometry: new PolygonGeom(ring) }))
      source.addFeature(new Feature({ geometry: new LineStringGeom([[0, 0], [1, 1]]), toolIndex: 0 }))
      const interaction = createGeoLineStringInteraction({ map, source, geoDrawingTask: polygonTask({ max: 1 }), selectInteraction })
      expect(interaction.isCapped()).to.equal(false)
      source.addFeature(new Feature({ geometry: new PolygonGeom(ring), toolIndex: 0 }))
      expect(interaction.isCapped()).to.equal(true)
      interaction.destroy()
    })

    it('draws a freehand area by dragging when the tool is freehand', function () {
      map.set('subjectExtent', [-100, -100, 100, 100])
      const interaction = createGeoLineStringInteraction({ map, source, geoDrawingTask: polygonTask({ freehand: true }), selectInteraction })
      const press = { coordinate: [0, 0], pixel: [10, 10], originalEvent: { pointerId: 1, isPrimary: true, button: 0 } }
      expect(drawOf().freehandCondition_(press)).to.equal(true)
      interaction.destroy()
    })
  })
})
