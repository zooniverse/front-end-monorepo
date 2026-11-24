import { clampToExtent, fromImagePixel, toImagePixel } from './PhotoPane'

describe('Component > GeoMapViewer > PhotoPane', function () {
  // A 2048 x 2048 photo as its source reports it: x runs right from 0, y runs up to 0.
  const extent = [0, -2048, 2048, 0]

  describe('toImagePixel', function () {
    it('should put the top left corner at 0, 0', function () {
      expect(toImagePixel([0, 0], extent)).to.deep.equal({ x: 0, y: 0 })
    })

    it('should count y downwards from the top', function () {
      expect(toImagePixel([512, -1536], extent)).to.deep.equal({ x: 512, y: 1536 })
    })

    it('should keep two decimal places', function () {
      expect(toImagePixel([10.12345, -20.98765], extent)).to.deep.equal({ x: 10.12, y: 20.99 })
    })
  })

  describe('fromImagePixel', function () {
    it('should return a pixel to the place it came from', function () {
      expect(fromImagePixel(toImagePixel([512, -1536], extent), extent)).to.deep.equal([512, -1536])
    })

    it('should follow a photo whose extent starts elsewhere', function () {
      expect(fromImagePixel({ x: 5, y: 7 }, [100, 200, 300, 400])).to.deep.equal([105, 393])
    })
  })

  describe('clampToExtent', function () {
    it('should leave a spot on the photo where it is', function () {
      expect(clampToExtent([512, -1536], extent)).to.deep.equal([512, -1536])
    })

    it('should bring a spot dragged off the photo back to its nearest edge', function () {
      expect(clampToExtent([-40, 25], extent)).to.deep.equal([0, 0])
      expect(clampToExtent([3000, -3000], extent)).to.deep.equal([2048, -2048])
    })
  })
})
