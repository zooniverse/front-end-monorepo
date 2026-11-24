import View from 'ol/View'

import { rotateView, zoomView } from './viewActions'

const degrees = view => (view.getRotation() * 180) / Math.PI

function createView() {
  return new View({ center: [0, 0], zoom: 4, constrainRotation: false })
}

describe('Helpers > viewActions', function () {
  describe('rotateView', function () {
    it('should turn the view clockwise by a positive step', function () {
      const view = createView()
      rotateView(view, 5)
      expect(degrees(view)).to.be.closeTo(5, 1e-9)
    })

    it('should turn the view counter-clockwise by a negative step', function () {
      const view = createView()
      rotateView(view, -5)
      expect(degrees(view)).to.be.closeTo(-5, 1e-9)
    })

    it('should add repeated steps up and return to exactly zero', function () {
      const view = createView()
      for (let i = 0; i < 7; i++) rotateView(view, 5)
      expect(degrees(view)).to.be.closeTo(35, 1e-9)
      for (let i = 0; i < 7; i++) rotateView(view, -5)
      expect(view.getRotation()).to.equal(0)
    })

    it('should leave the centre and zoom alone', function () {
      const view = createView()
      rotateView(view, 5)
      expect(view.getCenter()).to.deep.equal([0, 0])
      expect(view.getZoom()).to.equal(4)
    })
  })

  describe('zoomView', function () {
    it('should animate towards the next zoom level', function () {
      const view = createView()
      zoomView(view, 1)
      expect(view.getAnimating()).to.equal(true)
      view.cancelAnimations()
    })

    it('should stay within the view\'s zoom limits', function () {
      const view = new View({ center: [0, 0], zoom: 4, maxZoom: 4 })
      zoomView(view, 1)
      expect(view.getAnimating()).to.equal(false)
      expect(view.getZoom()).to.equal(4)
    })
  })
})
