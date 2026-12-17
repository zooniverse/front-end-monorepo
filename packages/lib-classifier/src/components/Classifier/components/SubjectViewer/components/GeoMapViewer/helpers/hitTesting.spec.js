import { get as getProjection } from 'ol/proj'

import { getFeaturePixelsAcrossWorldCopies } from './hitTesting'
import './registerProjections'

function mapIn (code) {
  return {
    getView: () => ({ getProjection: () => getProjection(code) }),
    getPixelFromCoordinate: coordinate => coordinate
  }
}

describe('helpers > hitTesting > getFeaturePixelsAcrossWorldCopies', function () {
  it('returns three candidates in a wrapping projection', function () {
    expect(getFeaturePixelsAcrossWorldCopies(mapIn('EPSG:3857'), [0, 0])).to.have.lengthOf(3)
  })

  it('returns a single candidate in a non-wrapping projection', function () {
    expect(getFeaturePixelsAcrossWorldCopies(mapIn('EPSG:3031'), [0, 0])).to.have.lengthOf(1)
  })
})
