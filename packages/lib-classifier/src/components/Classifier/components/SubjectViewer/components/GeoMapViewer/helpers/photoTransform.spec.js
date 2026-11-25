import { applyPhotoTransform, fitPhotoTransform, invertPhotoTransform, MINIMUM_FIT_PAIRS } from './photoTransform'

describe('Component > GeoMapViewer > helpers > photoTransform', function () {
  // A photo turned 37 degrees at 1.8 metres per pixel.
  const matrix = [1.4375, -1.0833, 404331.65, -1.0833, -1.4375, -1274792.36]
  const pixels = [[600, 600], [1500, 700], [1400, 1500], [700, 1400]]

  function pairsFor(transform, spots = pixels) {
    return spots.map(([x, y]) => ({ x, y, coordinate: applyPhotoTransform(transform, [x, y]) }))
  }

  function expectClose(actual, expected, tolerance = 1e-6) {
    actual.forEach((value, index) => expect(value).to.be.closeTo(expected[index], tolerance))
  }

  describe('applyPhotoTransform', function () {
    it('should place a photo pixel on the map', function () {
      expectClose(applyPhotoTransform([2, 0, 100, 0, -2, 500], [10, 20]), [120, 460])
    })
  })

  describe('invertPhotoTransform', function () {
    it('should take a map place back to its photo pixel', function () {
      const onMap = applyPhotoTransform(matrix, [812, 1377])
      expectClose(applyPhotoTransform(invertPhotoTransform(matrix), onMap), [812, 1377])
    })

    it('should return null for a transform that flattens the photo', function () {
      expect(invertPhotoTransform([1, 2, 0, 2, 4, 0])).to.equal(null)
    })
  })

  describe('fitPhotoTransform', function () {
    const sheared = [1.2, 0.4, 5000, -0.3, -1.9, 8000]

    it('should need 2 pairs for a similarity fit and 3 for an affine fit', function () {
      expect(MINIMUM_FIT_PAIRS).to.deep.equal({ similarity: 2, affine: 3 })
    })

    describe('with the similarity method', function () {
      it('should be the method when none is named', function () {
        const pairs = pairsFor(sheared)
        expect(fitPhotoTransform(pairs)).to.deep.equal(fitPhotoTransform(pairs, 'similarity'))
      })

      it('should recover a shift, turn and scale from 2 pairs', function () {
        expectClose(fitPhotoTransform(pairsFor(matrix, pixels.slice(0, 2)), 'similarity'), matrix)
      })

      it('should recover the transform from pairs on one line', function () {
        expectClose(fitPhotoTransform(pairsFor(matrix, [[100, 100], [200, 200], [300, 300]]), 'similarity'), matrix)
      })

      it('should never stretch or shear the photo, whatever the pairs say', function () {
        const [a, b, , d, e] = fitPhotoTransform(pairsFor(sheared), 'similarity')
        expect(d).to.be.closeTo(b, 1e-9)
        expect(e).to.be.closeTo(-a, 1e-9)
      })

      it('should spread the error when the pairs disagree', function () {
        const pairs = pairsFor(matrix)
        pairs[0].coordinate = [pairs[0].coordinate[0] + 40, pairs[0].coordinate[1]]
        const [east] = applyPhotoTransform(fitPhotoTransform(pairs, 'similarity'), [600, 600])
        const miss = Math.abs(east - pairs[0].coordinate[0])
        expect(miss).to.be.above(0.01)
        expect(miss).to.be.below(40)
      })

      it('should return null with fewer than 2 pairs', function () {
        expect(fitPhotoTransform(pairsFor(matrix).slice(0, 1), 'similarity')).to.equal(null)
        expect(fitPhotoTransform([], 'similarity')).to.equal(null)
      })

      it('should return null when the pairs are all on one photo pixel', function () {
        expect(fitPhotoTransform(pairsFor(matrix, [[100, 100], [100, 100]]), 'similarity')).to.equal(null)
      })
    })

    describe('with the affine method', function () {
      it('should recover the transform its pairs were made with', function () {
        expectClose(fitPhotoTransform(pairsFor(matrix), 'affine'), matrix)
      })

      it('should recover a transform that stretches and shears, from 3 pairs', function () {
        expectClose(fitPhotoTransform(pairsFor(sheared, pixels.slice(0, 3)), 'affine'), sheared)
      })

      it('should spread the error when the pairs disagree', function () {
        const pairs = pairsFor(matrix)
        pairs[0].coordinate = [pairs[0].coordinate[0] + 40, pairs[0].coordinate[1]]
        const [, , tx] = fitPhotoTransform(pairs, 'affine')
        const [east] = applyPhotoTransform(fitPhotoTransform(pairs, 'affine'), [600, 600])
        expect(tx).to.not.be.closeTo(matrix[2], 1e-6)
        expect(Math.abs(east - pairs[0].coordinate[0])).to.be.below(40)
      })

      it('should return null with fewer than 3 pairs', function () {
        expect(fitPhotoTransform(pairsFor(matrix).slice(0, 2), 'affine')).to.equal(null)
        expect(fitPhotoTransform([], 'affine')).to.equal(null)
      })

      it('should return null when the pairs are all on one line', function () {
        expect(fitPhotoTransform(pairsFor(matrix, [[100, 100], [200, 200], [300, 300]]), 'affine')).to.equal(null)
      })
    })
  })
})
