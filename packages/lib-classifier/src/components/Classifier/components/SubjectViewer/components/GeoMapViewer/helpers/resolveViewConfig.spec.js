import resolveViewConfig, { CODE_VIEW_DEFAULTS, subjectViewTier } from './resolveViewConfig'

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

  describe('subjectViewTier', function () {
    it('reads the view settings a subject carries', function () {
      const geoJSON = { type: 'FeatureCollection', features: [], view: { zoom: 11, rotation: 45 } }
      expect(subjectViewTier(geoJSON)).to.deep.equal({ zoom: 11, rotation: 45, bbox: undefined })
    })

    it('takes the box from the GeoJSON bbox', function () {
      const geoJSON = { type: 'FeatureCollection', features: [], bbox: [2, 2, 3, 3], view: { zoom: 11 } }
      expect(subjectViewTier(geoJSON).bbox).to.deep.equal([2, 2, 3, 3])
    })

    it('lets a subject override some settings and leave the rest to the workflow', function () {
      const geoJSON = { type: 'FeatureCollection', features: [], view: { zoom: 11 } }
      expect(resolveViewConfig(CODE_VIEW_DEFAULTS, workflow, subjectViewTier(geoJSON))).to.deep.equal({
        projection: 'EPSG:3031',
        zoom: 11,
        minZoom: 5,
        maxZoom: 15,
        bbox: [0, 0, 1, 1]
      })
    })

    it('names no settings for a subject that carries none', function () {
      expect(resolveViewConfig(workflow, subjectViewTier({ type: 'FeatureCollection', features: [] }))).to.deep.equal(workflow)
      expect(resolveViewConfig(workflow, subjectViewTier(undefined))).to.deep.equal(workflow)
    })
  })
})
