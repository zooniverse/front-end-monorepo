import resolveViewConfig, { CODE_VIEW_DEFAULTS } from './resolveViewConfig'

describe('helpers > resolveViewConfig', function () {
  const workflow = { projection: 'EPSG:3031', zoom: 9, minZoom: 5, maxZoom: 15, bbox: [0, 0, 1, 1] }

  it('falls back to the code defaults', function () {
    expect(resolveViewConfig(CODE_VIEW_DEFAULTS, undefined)).to.deep.equal({ projection: 'EPSG:3857' })
  })

  it('lets a higher tier override only the settings it names', function () {
    expect(resolveViewConfig(CODE_VIEW_DEFAULTS, workflow, { bbox: [2, 2, 3, 3] })).to.deep.equal({
      projection: 'EPSG:3031',
      zoom: 9,
      minZoom: 5,
      maxZoom: 15,
      bbox: [2, 2, 3, 3]
    })
  })

  it('ignores undefined and null values in a higher tier', function () {
    const resolved = resolveViewConfig(workflow, { zoom: undefined, bbox: null })
    expect(resolved.zoom).to.equal(9)
    expect(resolved.bbox).to.deep.equal([0, 0, 1, 1])
  })

  it('keeps a zero value from a higher tier', function () {
    expect(resolveViewConfig(workflow, { minZoom: 0 }).minZoom).to.equal(0)
  })
})
