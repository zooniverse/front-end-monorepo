import { Feature } from 'ol'
import LineStringGeom from 'ol/geom/LineString'
import PointGeom from 'ol/geom/Point'
import PolygonGeom from 'ol/geom/Polygon'

import { getPathGeometryType, getPathVertices, isPathFeature, isPathTool, setPathVertices } from './pathFeatures'

const RING = [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]
const line = () => new Feature({ geometry: new LineStringGeom([[0, 0], [5, 5], [9, 1]]) })
const drawnPolygon = () => new Feature({ geometry: new PolygonGeom([RING]), toolIndex: 0 })
const subjectPolygon = () => new Feature({ geometry: new PolygonGeom([RING]) })

describe('helpers > pathFeatures', function () {
  it('names the line and the polygon tools as path tools', function () {
    expect(isPathTool('SegmentedLine')).to.equal(true)
    expect(isPathTool('Polygon')).to.equal(true)
    expect(isPathTool('Point')).to.equal(false)
    expect(isPathTool('TiePoint')).to.equal(false)
    expect(isPathTool(undefined)).to.equal(false)
  })

  it('gives the geometry each path tool draws', function () {
    expect(getPathGeometryType('SegmentedLine')).to.equal('LineString')
    expect(getPathGeometryType('Polygon')).to.equal('Polygon')
    expect(getPathGeometryType('Point')).to.equal(undefined)
  })

  it('counts a line as a path', function () {
    expect(isPathFeature(line())).to.equal(true)
  })

  it('counts a polygon a tool drew as a path', function () {
    expect(isPathFeature(drawnPolygon())).to.equal(true)
  })

  it('does not count a subject\'s own polygon, a point, or nothing', function () {
    expect(isPathFeature(subjectPolygon())).to.equal(false)
    expect(isPathFeature(new Feature({ geometry: new PointGeom([0, 0]) }))).to.equal(false)
    expect(isPathFeature(undefined)).to.equal(false)
  })

  it('gives a line\'s points and a polygon\'s corners, each once', function () {
    expect(getPathVertices(line())).to.deep.equal([[0, 0], [5, 5], [9, 1]])
    expect(getPathVertices(drawnPolygon())).to.deep.equal(RING.slice(0, -1))
    expect(getPathVertices(undefined)).to.deep.equal([])
  })

  it('moves a line\'s points and keeps a polygon closed', function () {
    const lineFeature = line()
    setPathVertices(lineFeature, [[1, 1], [2, 2]])
    expect(lineFeature.getGeometry().getCoordinates()).to.deep.equal([[1, 1], [2, 2]])
    const polygon = drawnPolygon()
    setPathVertices(polygon, [[1, 1], [9, 1], [5, 9]])
    expect(polygon.getGeometry().getCoordinates()).to.deep.equal([[[1, 1], [9, 1], [5, 9], [1, 1]]])
  })
})
