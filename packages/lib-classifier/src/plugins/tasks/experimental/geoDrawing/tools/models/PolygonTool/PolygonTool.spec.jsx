import PolygonTool from './PolygonTool'

describe('Model > PolygonTool', function () {
  it('should have a type of "Polygon"', function () {
    expect(PolygonTool.create({ type: 'Polygon' }).type).to.equal('Polygon')
  })

  it('should default color and label to empty strings', function () {
    const tool = PolygonTool.create({ type: 'Polygon' })
    expect(tool.color).to.equal('')
    expect(tool.label).to.equal('')
  })

  it('should default min_vertices to 3, the fewest points that enclose an area', function () {
    expect(PolygonTool.create({ type: 'Polygon' }).min_vertices).to.equal(3)
  })

  it('should default max_vertices and max to undefined (no upper bound)', function () {
    const tool = PolygonTool.create({ type: 'Polygon' })
    expect(tool.max_vertices).to.equal(undefined)
    expect(tool.max).to.equal(undefined)
  })

  it('should default min to 0', function () {
    expect(PolygonTool.create({ type: 'Polygon' }).min).to.equal(0)
  })

  it('should default freehand to false, so areas are drawn click by click', function () {
    expect(PolygonTool.create({ type: 'Polygon' }).freehand).to.equal(false)
  })

  it('should read counts the workflow sends as strings', function () {
    const tool = PolygonTool.create({ type: 'Polygon', max: '2', min_vertices: '4', max_vertices: '12' })
    expect(tool.max).to.equal(2)
    expect(tool.min_vertices).to.equal(4)
    expect(tool.max_vertices).to.equal(12)
  })
})
