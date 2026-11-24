import getGridAzimuth from './getGridAzimuth'
import './registerProjections'

describe('Component > GeoMapViewer > helpers > getGridAzimuth', function () {
  it('leaves a bearing alone where the top of the map is north', function () {
    expect(getGridAzimuth(120, [162.42, -77.71], 'EPSG:3857')).to.be.closeTo(120, 0.001)
  })

  it('turns a bearing by the longitude on a south polar map', function () {
    expect(getGridAzimuth(335.8323, [162.42088, -77.71298], 'EPSG:3031')).to.be.closeTo(138.2532, 0.001)
  })

  it('answers between 0 and 360', function () {
    expect(getGridAzimuth(10, [-90, -80], 'EPSG:3031')).to.be.closeTo(280, 0.001)
  })
})
