import { get as getProjection, transform } from 'ol/proj'
import './registerProjections'

describe('helpers > registerProjections', function () {
  it('registers EPSG:26915 (UTM 15N) so non-web-mercator COGs can reproject', function () {
    expect(getProjection('EPSG:26915')).to.not.equal(null)
  })

  describe('EPSG:3031 (Antarctic Polar Stereographic)', function () {
    const MCMURDO_DRY_VALLEYS = [162.5, -77.6]

    it('is registered', function () {
      expect(getProjection('EPSG:3031')).to.not.equal(null)
    })

    it('has an extent so it can serve as a map view projection', function () {
      expect(getProjection('EPSG:3031').getExtent()).to.have.lengthOf(4)
    })

    it('does not wrap east-west', function () {
      expect(getProjection('EPSG:3031').canWrapX()).to.equal(false)
    })

    it('places the McMurdo Dry Valleys about 1,400 km from the pole, toward +x and -y', function () {
      const [x, y] = transform(MCMURDO_DRY_VALLEYS, 'EPSG:4326', 'EPSG:3031')
      expect(x).to.be.greaterThan(0)
      expect(y).to.be.lessThan(0)
      expect(Math.hypot(x, y)).to.be.within(1.3e6, 1.45e6)
    })

    it('round-trips lon/lat', function () {
      const projected = transform(MCMURDO_DRY_VALLEYS, 'EPSG:4326', 'EPSG:3031')
      const [lon, lat] = transform(projected, 'EPSG:3031', 'EPSG:4326')
      expect(lon).to.be.closeTo(MCMURDO_DRY_VALLEYS[0], 1e-6)
      expect(lat).to.be.closeTo(MCMURDO_DRY_VALLEYS[1], 1e-6)
    })
  })
})
