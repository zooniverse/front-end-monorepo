import Feature from 'ol/Feature'
import { Point } from 'ol/geom'
import VectorSource from 'ol/source/Vector'

import { countTiePoints, getTiePointColor, getTiePointStyle, isTiePointFeature, TIE_POINT_COLORS } from './tiePoints'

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
})
