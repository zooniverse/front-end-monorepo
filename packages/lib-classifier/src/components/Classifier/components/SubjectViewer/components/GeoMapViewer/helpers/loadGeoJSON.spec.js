import { Map, View } from 'ol'
import { Select } from 'ol/interaction'
import { transform, transformExtent } from 'ol/proj'
import Projection from 'ol/proj/Projection'
import VectorSource from 'ol/source/Vector'
import VectorLayer from 'ol/layer/Vector'
import { geoJSONOptions } from './constants'
import loadGeoJSON from './loadGeoJSON'
import './registerProjections'

const pointCollection = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [2.2944810, 48.8583701] },
      properties: {}
    }
  ]
}

describe('helpers > loadGeoJSON', function () {
  let source, map, select

  beforeEach(function () {
    source = new VectorSource()
    const layer = new VectorLayer({ source })
    map = new Map({
      layers: [layer],
      view: new View({ center: [0, 0], zoom: 1 })
    })
    map.setSize([800, 600])
    select = new Select({ layers: [layer] })
    map.addInteraction(select)
  })

  afterEach(function () {
    map.setTarget(undefined)
  })

  it('adds the subject features to the source', function () {
    loadGeoJSON({ map, source, select, data: pointCollection })
    expect(source.getFeatures()).to.have.length(1)
  })

  it('places the subject features in the projection of the map view', function () {
    const lonLat = [162.5, -77.6]
    const polarMap = new Map({ view: new View({ projection: 'EPSG:3031', center: [0, 0], zoom: 1 }) })
    polarMap.setSize([800, 600])
    const data = {
      type: 'FeatureCollection',
      features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: lonLat }, properties: {} }]
    }
    loadGeoJSON({ map: polarMap, source, select, data })
    const [x, y] = source.getFeatures()[0].getGeometry().getCoordinates()
    const [expectedX, expectedY] = transform(lonLat, 'EPSG:4326', 'EPSG:3031')
    expect(x).to.be.closeTo(expectedX, 1)
    expect(y).to.be.closeTo(expectedY, 1)
  })

  it('selects the first feature by default', function () {
    loadGeoJSON({ map, source, select, data: pointCollection })
    expect(select.getFeatures().getLength()).to.equal(1)
  })

  it('does not select any feature when autoSelect is false', function () {
    loadGeoJSON({ map, source, select, data: pointCollection, autoSelect: false })
    expect(source.getFeatures()).to.have.length(1)
    expect(select.getFeatures().getLength()).to.equal(0)
  })

  it('clears the source and selects nothing when data is null', function () {
    loadGeoJSON({ map, source, select, data: pointCollection })
    loadGeoJSON({ map, source, select, data: null })
    expect(source.getFeatures()).to.have.length(0)
  })

  it('handles an empty FeatureCollection without selecting', function () {
    loadGeoJSON({ map, source, select, data: { type: 'FeatureCollection', features: [] } })
    expect(source.getFeatures()).to.have.length(0)
    expect(select.getFeatures().getLength()).to.equal(0)
  })

  it('constrains the view to the bbox when the FeatureCollection is empty', function () {
    const bbox = [-91.05, 47.96, -90.97, 48.01]
    loadGeoJSON({ map, source, select, data: { type: 'FeatureCollection', bbox, features: [] } })
    const expected = transformExtent(bbox, geoJSONOptions(map).dataProjection, geoJSONOptions(map).featureProjection)
    expect(map.get('subjectExtent')).to.deep.equal(expected)
    expect(map.getLayers().getArray().some(layer => layer.get('extentMask'))).to.equal(true)
    expect(select.getFeatures().getLength()).to.equal(0)
  })

  it('does not constrain when there is no bbox and no features', function () {
    loadGeoJSON({ map, source, select, data: { type: 'FeatureCollection', features: [] } })
    expect(map.get('subjectExtent')).to.equal(undefined)
    expect(map.getLayers().getArray().some(layer => layer.get('extentMask'))).to.equal(false)
  })

  it('does not constrain when the FeatureCollection has features but no bbox', function () {
    const spreadPoints = {
      type: 'FeatureCollection',
      features: [
        { type: 'Feature', geometry: { type: 'Point', coordinates: [151.2768, -33.89155] }, properties: {} },
        { type: 'Feature', geometry: { type: 'Point', coordinates: [151.28849, -33.79645] }, properties: {} }
      ]
    }
    loadGeoJSON({ map, source, select, data: spreadPoints })
    expect(source.getFeatures()).to.have.length(2)
    expect(map.get('subjectExtent')).to.equal(undefined)
    expect(map.getLayers().getArray().some(layer => layer.get('extentMask'))).to.equal(false)
    expect(select.getFeatures().getLength()).to.equal(1)
  })

  it('constrains to the bbox, not the features extent, when both are present', function () {
    const bbox = [-91.05, 47.96, -90.97, 48.01]
    const data = {
      type: 'FeatureCollection',
      bbox,
      features: [
        { type: 'Feature', geometry: { type: 'Point', coordinates: [-91.0, 47.98] }, properties: {} }
      ]
    }
    loadGeoJSON({ map, source, select, data })
    const expected = transformExtent(bbox, geoJSONOptions(map).dataProjection, geoJSONOptions(map).featureProjection)
    expect(map.get('subjectExtent')).to.deep.equal(expected)
    expect(map.getLayers().getArray().some(layer => layer.get('extentMask'))).to.equal(true)
  })

  it('returns the subject bbox extent the view is constrained to', function () {
    const bbox = [-91.05, 47.96, -90.97, 48.01]
    const data = {
      type: 'FeatureCollection',
      bbox,
      features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: [-91.0, 47.98] }, properties: {} }]
    }
    const expected = transformExtent(bbox, geoJSONOptions(map).dataProjection, geoJSONOptions(map).featureProjection)
    expect(loadGeoJSON({ map, source, select, data })).to.deep.equal(expected)
  })

  it('returns null when the subject has no bbox', function () {
    expect(loadGeoJSON({ map, source, select, data: pointCollection })).to.equal(null)
  })

  it('returns null when there is no data', function () {
    expect(loadGeoJSON({ map, source, select, data: null })).to.equal(null)
  })

  describe('with view settings', function () {
    const bbox = [-91.05, 47.96, -90.97, 48.01]
    const center = transform([-91.01, 47.985], 'EPSG:4326', 'EPSG:3857')

    it('opens at the set zoom, centered on the bbox', function () {
      loadGeoJSON({ map, source, select, data: pointCollection, viewConfig: { bbox, zoom: 9 } })
      const view = map.getView()
      expect(view.getZoom()).to.equal(9)
      expect(view.getCenter()[0]).to.be.closeTo(center[0], 1)
    })

    it('limits how far the volunteer can zoom in and out', function () {
      loadGeoJSON({ map, source, select, data: pointCollection, viewConfig: { bbox, minZoom: 5, maxZoom: 15 } })
      expect(map.getView().getMinZoom()).to.equal(5)
      expect(map.getView().getMaxZoom()).to.equal(15)
    })

    it('lets the set zoom sit further out than the whole bbox', function () {
      loadGeoJSON({ map, source, select, data: pointCollection, viewConfig: { bbox, zoom: 4 } })
      expect(map.getView().getZoom()).to.equal(4)
    })

    it('turns the map by the set rotation, in degrees clockwise', function () {
      loadGeoJSON({ map, source, select, data: pointCollection, viewConfig: { bbox, rotation: 90 } })
      expect(map.getView().getRotation()).to.be.closeTo(Math.PI / 2, 1e-9)
    })

    it('turns the map by a small rotation without snapping back to north', function () {
      map.setView(new View({ center: [0, 0], zoom: 1, constrainRotation: false }))
      loadGeoJSON({ map, source, select, data: pointCollection, viewConfig: { bbox, rotation: 3 } })
      expect(map.getView().getRotation()).to.be.closeTo((3 * Math.PI) / 180, 1e-9)
    })

    it('applies the zoom limits when there is no bbox', function () {
      loadGeoJSON({ map, source, select, data: pointCollection, viewConfig: { minZoom: 5, maxZoom: 15, zoom: 9 } })
      const view = map.getView()
      expect([view.getMinZoom(), view.getMaxZoom(), view.getZoom()]).to.deep.equal([5, 15, 9])
    })

    it('opens on the bbox when the subject has no data', function () {
      loadGeoJSON({ map, source, select, data: null, viewConfig: { bbox, zoom: 9 } })
      expect(map.getView().getZoom()).to.equal(9)
      expect(map.get('subjectExtent')).to.exist
    })

    it('leaves the zoom limits open when no settings are given', function () {
      loadGeoJSON({ map, source, select, data: pointCollection })
      const view = map.getView()
      expect([view.getMinZoom(), view.getMaxZoom(), view.getRotation()]).to.deep.equal([0, 28, 0])
    })
  })

  describe('with a view measured in pixels', function () {
    it('moves to the whole image when the subject names no place', function () {
      const projection = new Projection({ code: 'image-pixels', units: 'pixels', extent: [0, 0, 2048, 1024] })
      map.setView(new View({ projection, center: [0, 0], zoom: 0 }))
      loadGeoJSON({ map, source, select, data: undefined, viewConfig: {} })
      expect(map.getView().getAnimating()).to.equal(true)
    })

    it('leaves a map view where it is when the subject names no place', function () {
      loadGeoJSON({ map, source, select, data: undefined, viewConfig: {} })
      expect(map.getView().getAnimating()).to.equal(false)
      expect(map.getView().getCenter()).to.deep.equal([0, 0])
    })
  })
})
