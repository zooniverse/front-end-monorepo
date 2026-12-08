import { Feature } from 'ol'
import PolygonGeom from 'ol/geom/Polygon'

import Polygon from './Polygon'

const RING = [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]
const task = { tools: [{ type: 'Point', color: '#00ff00' }, { type: 'Polygon', color: '#ff0000' }] }

describe('Model > Polygon', function () {
  it('should be created from GeoJSON', function () {
    const polygon = Polygon.create({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [RING] }, properties: {} })
    expect(polygon.geometry.type).to.equal('Polygon')
    expect(polygon.geometry.coordinates[0].length).to.equal(5)
  })

  it('should be created from an OpenLayers geometry', function () {
    const polygon = Polygon.create({ geometry: new PolygonGeom([RING]), properties: { toolIndex: 1 } })
    expect(polygon.type).to.equal('Feature')
    expect(polygon.geometry.type).to.equal('Polygon')
    expect(polygon.geometry.coordinates[0][2]).to.deep.equal([10, 10])
  })

  it('should give its corners once each, without the closing repeat', function () {
    const polygon = Polygon.create({ geometry: new PolygonGeom([RING]) })
    const feature = new Feature({ geometry: new PolygonGeom([RING]) })
    expect(polygon.getCoordinates({ feature })).to.deep.equal(RING.slice(0, -1))
  })

  it('should belong to the tool that drew it', function () {
    const polygon = Polygon.create({ geometry: new PolygonGeom([RING]) })
    const feature = new Feature({ geometry: new PolygonGeom([RING]), toolIndex: 1 })
    expect(polygon.getTool({ feature, geoDrawingTask: task })).to.equal(task.tools[1])
  })

  it('should belong to no tool when nothing drew it, such as a subject\'s survey area', function () {
    const polygon = Polygon.create({ geometry: new PolygonGeom([RING]) })
    const feature = new Feature({ geometry: new PolygonGeom([RING]) })
    expect(polygon.getTool({ feature, geoDrawingTask: task })).to.equal(undefined)
    expect(polygon.getStyles({ feature, geoDrawingTask: task })).to.equal(undefined)
  })

  it('should draw in the tool colour with a see-through fill', function () {
    const polygon = Polygon.create({ geometry: new PolygonGeom([RING]) })
    const feature = new Feature({ geometry: new PolygonGeom([RING]), toolIndex: 1 })
    const [shape] = polygon.getStyles({ feature, geoDrawingTask: task })
    expect(shape.getStroke().getColor()).to.equal('#ff0000')
    const fill = shape.getFill().getColor()
    expect(fill.slice(0, 3)).to.deep.equal([255, 0, 0])
    expect(fill[3]).to.be.below(0.5)
  })

  it('should mark each corner when selected', function () {
    const polygon = Polygon.create({ geometry: new PolygonGeom([RING]) })
    const feature = new Feature({ geometry: new PolygonGeom([RING]), toolIndex: 1 })
    const styles = polygon.getStyles({ feature, geoDrawingTask: task, isSelected: true })
    expect(styles.length).to.equal(1 + 4)
  })
})
