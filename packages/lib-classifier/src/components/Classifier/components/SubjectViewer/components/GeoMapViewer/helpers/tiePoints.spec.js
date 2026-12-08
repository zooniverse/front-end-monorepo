import Feature from 'ol/Feature'
import { Point } from 'ol/geom'
import VectorSource from 'ol/source/Vector'

import { countTiePoints, getTiePointColor, getTiePointStyle, isTiePointFeature, recordTiePoints, renumberTiePoints, TIE_POINT_COLORS } from './tiePoints'

describe('helpers > tiePoints', function () {
  describe('isTiePointFeature', function () {
    it('should recognise a feature that carries a pair number', function () {
      expect(isTiePointFeature(new Feature({ geometry: new Point([0, 0]), pair: 1 }))).to.equal(true)
    })

    it('should not recognise a plain point', function () {
      expect(isTiePointFeature(new Feature({ geometry: new Point([0, 0]) }))).to.equal(false)
      expect(isTiePointFeature(undefined)).to.equal(false)
    })
  })

  describe('getTiePointColor', function () {
    it('should give each pair its own colour', function () {
      const colors = TIE_POINT_COLORS.map((_, index) => getTiePointColor(index + 1))
      expect(new Set(colors).size).to.equal(TIE_POINT_COLORS.length)
    })

    it('should start the colours again after the last one', function () {
      expect(getTiePointColor(TIE_POINT_COLORS.length + 1)).to.equal(getTiePointColor(1))
    })
  })

  describe('countTiePoints', function () {
    it('should count only the features that carry a pair number', function () {
      const source = new VectorSource({
        features: [
          new Feature({ geometry: new Point([0, 0]), pair: 1 }),
          new Feature({ geometry: new Point([1, 1]), pair: 2 }),
          new Feature({ geometry: new Point([2, 2]) })
        ]
      })
      expect(countTiePoints(source)).to.equal(2)
    })
  })

  describe('renumberTiePoints', function () {
    it('should close the gap a deleted pair leaves and keep the order', function () {
      const first = new Feature({ geometry: new Point([0, 0]), pair: 1 })
      const third = new Feature({ geometry: new Point([2, 2]), pair: 3 })
      const fourth = new Feature({ geometry: new Point([3, 3]), pair: 4 })
      const plain = new Feature({ geometry: new Point([9, 9]) })
      const source = new VectorSource({ features: [fourth, plain, first, third] })
      renumberTiePoints(source)
      expect([first, third, fourth].map(feature => feature.get('pair'))).to.deep.equal([1, 2, 3])
      expect(plain.get('pair')).to.equal(undefined)
    })

    it('should leave pairs that already count from 1 untouched', function () {
      const source = new VectorSource({
        features: [
          new Feature({ geometry: new Point([0, 0]), pair: 1 }),
          new Feature({ geometry: new Point([1, 1]), pair: 2 })
        ]
      })
      let changes = 0
      source.on('changefeature', () => { changes += 1 })
      renumberTiePoints(source)
      expect(changes).to.equal(0)
    })
  })

  describe('getTiePointStyle', function () {
    it('should label the marker with its pair number', function () {
      expect(getTiePointStyle({ pair: 3 }).getText().getText()).to.equal('3')
    })

    it('should fill a complete marker with its pair colour', function () {
      const style = getTiePointStyle({ pair: 2 })
      expect(style.getImage().getFill().getColor()).to.equal(getTiePointColor(2))
    })

    it('should draw a pending marker white inside, outlined in its pair colour', function () {
      const style = getTiePointStyle({ pair: 2, isPending: true })
      expect(style.getImage().getFill().getColor()).to.equal('#ffffff')
      expect(style.getImage().getStroke().getColor()).to.equal(getTiePointColor(2))
    })

    it('should draw a selected marker larger', function () {
      const selected = getTiePointStyle({ pair: 1, isSelected: true })
      const plain = getTiePointStyle({ pair: 1 })
      expect(selected.getImage().getRadius()).to.be.greaterThan(plain.getImage().getRadius())
    })
  })

  describe('recordTiePoints', function () {
    const point = (coordinates, properties) => ({ type: 'Feature', geometry: { type: 'Point', coordinates }, properties })
    const line = { type: 'Feature', geometry: { type: 'LineString', coordinates: [[0, 0], [1, 1]] }, properties: { toolIndex: 1, layer: 0 } }

    it('should record a pair as its map point with the photo x and y, its tool and its layer', function () {
      const features = [point([162.3, -77.7], { pair: 1, x: 612.4, y: 1480.25, toolIndex: 0, layer: 2 })]
      expect(recordTiePoints(features)).to.deep.equal([point([162.3, -77.7], { x: 612.4, y: 1480.25, toolIndex: 0, layer: 2 })])
    })

    it('should record the pairs in the order they were placed', function () {
      const features = [
        point([2, 2], { pair: 2, x: 20, y: 20, toolIndex: 0 }),
        point([1, 1], { pair: 1, x: 10, y: 10, toolIndex: 0 })
      ]
      expect(recordTiePoints(features).map(feature => feature.properties)).to.deep.equal([
        { x: 10, y: 10, toolIndex: 0 },
        { x: 20, y: 20, toolIndex: 0 }
      ])
    })

    it('should leave features drawn with other tools as they are', function () {
      const features = [line, point([1, 1], { pair: 1, x: 10, y: 10, toolIndex: 0 })]
      expect(recordTiePoints(features)[0]).to.deep.equal(line)
    })
  })
})
