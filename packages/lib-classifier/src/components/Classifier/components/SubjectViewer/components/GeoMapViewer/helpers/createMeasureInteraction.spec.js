import LineString from 'ol/geom/LineString'
import { get as getProjection, transform } from 'ol/proj'

import { formatLength } from './createMeasureInteraction'
import './registerProjections'

// One degree of latitude along a meridian is about 111.7 km this far south.
const ENDS = [[162.5, -77], [162.5, -78]]

function lineIn (code) {
  return new LineString(ENDS.map(lonLat => transform(lonLat, 'EPSG:4326', code)))
}

function kilometers (text) {
  return Number(text.replace(/[^\d.]/g, '')) / 1000
}

describe('helpers > createMeasureInteraction > formatLength', function () {
  it('measures ground distance on a Web Mercator map', function () {
    const text = formatLength(lineIn('EPSG:3857'), 'meters', getProjection('EPSG:3857'))
    expect(kilometers(text)).to.be.within(111, 112)
  })

  it('measures the same ground distance on a polar map', function () {
    const text = formatLength(lineIn('EPSG:3031'), 'meters', getProjection('EPSG:3031'))
    expect(kilometers(text)).to.be.within(111, 112)
  })
})
