import { Map, View } from 'ol'
import { transform } from 'ol/proj'

import getViewportBbox from './getViewportBbox'
import './registerProjections'

describe('helpers > getViewportBbox', function () {
  it('returns null when the map has no size', function () {
    const map = new Map({ view: new View({ center: [0, 0], zoom: 2 }) })
    expect(getViewportBbox(map)).to.equal(null)
  })

  it('returns the viewport extent as an EPSG:4326 bbox', function () {
    const map = new Map({ view: new View({ center: [0, 0], zoom: 2 }) })
    map.setSize([800, 600])
    const bbox = getViewportBbox(map)
    expect(bbox).to.have.length(4)
    const [minLon, minLat, maxLon, maxLat] = bbox
    expect(minLon).to.be.lessThan(maxLon)
    expect(minLat).to.be.lessThan(maxLat)
    expect(minLon).to.be.at.least(-180.001)
    expect(maxLat).to.be.at.most(90.001)
  })

  it('reads the extent in the view projection, so a polar view stays near the pole', function () {
    const center = transform([162.5, -77.6], 'EPSG:4326', 'EPSG:3031')
    const map = new Map({ view: new View({ projection: 'EPSG:3031', center, zoom: 8 }) })
    map.setSize([800, 600])
    const [, minLat, , maxLat] = getViewportBbox(map)
    expect(minLat).to.be.within(-79, -76)
    expect(maxLat).to.be.within(-79, -76)
  })

  it('returns null without a map', function () {
    expect(getViewportBbox(null)).to.equal(null)
  })
})
