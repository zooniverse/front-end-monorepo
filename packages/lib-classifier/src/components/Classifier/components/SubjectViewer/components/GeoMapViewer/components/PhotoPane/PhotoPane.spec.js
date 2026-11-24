import { clampToExtent, fromImagePixel, getPhotoCursor, getTransformRotation, toImagePixel } from './PhotoPane'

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

  describe('getTransformRotation', function () {
    it('should be 0 for a photo with no transform', function () {
      expect(getTransformRotation(undefined)).to.equal(0)
      expect(getTransformRotation({ matrix: [] })).to.equal(0)
    })

    it('should be 0 when the top of the photo points at the map\'s north', function () {
      expect(getTransformRotation({ matrix: [2, 0, 500, 0, -2, 900] })).to.equal(0)
    })

    it('should be 90 when the top of the photo points at the map\'s east', function () {
      expect(getTransformRotation({ matrix: [0, 2, 500, -2, 0, 900] })).to.equal(90)
    })

    it('should read a turn to the right as a positive angle, whatever the scale', function () {
      const matrix = [1.4375, -1.0833, 404331.6519, -1.0833, -1.4375, -1274792.358]
      expect(getTransformRotation({ matrix })).to.be.closeTo(37, 0.01)
    })

    it('should read a turn to the left as a negative angle', function () {
      const turn = (-52 * Math.PI) / 180
      const matrix = [0.9 * Math.cos(turn), 0.9 * Math.sin(turn), 0, -0.9 * Math.sin(turn), -0.9 * Math.cos(turn), 0]
      expect(getTransformRotation({ matrix })).to.be.closeTo(-52, 0.0001)
    })
  })

  describe('getPhotoCursor', function () {
    it('should show a crosshair where a mark can be placed', function () {
      expect(getPhotoCursor({ canPlace: true, isOnPhoto: true })).to.equal('crosshair')
    })

    it('should show a plain arrow where no mark can be placed', function () {
      expect(getPhotoCursor({ canPlace: false, isOnPhoto: true })).to.equal('default')
      expect(getPhotoCursor({ canPlace: true, isOnPhoto: false })).to.equal('default')
    })

    it('should show a pointing hand over a marker', function () {
      expect(getPhotoCursor({ isOverMarker: true, canPlace: true, isOnPhoto: true })).to.equal('pointer')
    })

    it('should show an open hand over the selected marker', function () {
      expect(getPhotoCursor({ isOverSelected: true, isOverMarker: true })).to.equal('grab')
    })

    it('should show a closed hand while a marker is dragged', function () {
      expect(getPhotoCursor({ isDragging: true, isOverSelected: true })).to.equal('grabbing')
    })
  })
})
