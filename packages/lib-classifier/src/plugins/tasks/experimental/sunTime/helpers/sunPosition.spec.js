import sunPosition, { equationOfTime } from './sunPosition'

describe('Tasks > SunTime > helpers > sunPosition', function () {
  it('finds the sun over the Dry Valleys on 12 December 2014 at 02:30 UTC', function () {
    const { azimuth, elevation } = sunPosition(new Date('2014-12-12T02:30:00Z'), -77.71298, 162.42088)
    expect(azimuth).to.be.closeTo(335.8323, 0.001)
    expect(elevation).to.be.closeTo(34.3881, 0.001)
  })

  it('puts the midday sun due south of a northern place, at 90 - latitude + declination', function () {
    const { azimuth, elevation } = sunPosition(new Date('2024-03-20T12:07:30Z'), 51.4779, 0)
    expect(azimuth).to.be.closeTo(180, 0.5)
    expect(elevation).to.be.closeTo(38.5, 0.3)
  })

  it('puts the sun below the horizon at midnight in the tropics', function () {
    expect(sunPosition(new Date('2024-06-21T00:00:00Z'), 0, 0).elevation).to.be.below(-60)
  })

  it('turns the sun through a whole circle in a polar summer day, never setting', function () {
    const day = Array.from({ length: 24 }, (_, hour) => (
      sunPosition(new Date(Date.UTC(2014, 11, 12, hour)), -77.71298, 162.42088)
    ))
    expect(Math.min(...day.map(sun => sun.elevation))).to.be.above(0)
    expect(Math.max(...day.map(sun => sun.azimuth)) - Math.min(...day.map(sun => sun.azimuth))).to.be.above(330)
  })

  describe('equationOfTime', function () {
    it('is about -14 minutes in mid February and +16 minutes in early November', function () {
      expect(equationOfTime(new Date('2024-02-11T12:00:00Z'))).to.be.closeTo(-14.2, 0.2)
      expect(equationOfTime(new Date('2024-11-03T12:00:00Z'))).to.be.closeTo(16.5, 0.2)
    })
  })
})
