import { getSnapshot, getType } from 'mobx-state-tree'

import { dataSeries, tessLightCurve, variableStar } from '@test/fixtures/jsonSubjectData'
import JSONData from './'

describe('Models > JSONData', function () {

  const barChartSnapshot = {
    data: [
      {
        label: 'apples',
        value: 23
      },
      {
        label: 'oranges',
        value: 25
      },
      {
        label: 'pears',
        value: 12
      }
    ],
    chartOptions: {
      xAxisLabel: 'X-Axis',
      yAxisLabel: 'Y-Axis'
    }
  }

  const geoJSONSnapshot = {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [2.2944810, 48.8583701]
        },
        properties: {
          name: 'Eiffel Tower'
        }
      }
    ]
  }

  it('should load TESS data', function () {
    const tessData = JSONData.create(tessLightCurve)
    const dataType = getType(tessData).name
    expect(dataType).to.equal('TESSLightCurve')
  })

  it('should load series data', function () {
    const seriesData = JSONData.create(dataSeries)
    const dataType = getType(seriesData).name
    expect(dataType).to.equal('DataSeriesPlot')
  })

  it('should load bar chart data', function () {
    const barData = JSONData.create(barChartSnapshot)
    const dataType = getType(barData).name
    expect(dataType).to.equal('BarChart')
  })

  it('should load GeoJSON data', function () {
    const geoData = JSONData.create(geoJSONSnapshot)
    const dataType = getType(geoData).name
    expect(dataType).to.equal('GeoJSON')
  })

  it('should preserve the GeoJSON bbox', function () {
    const bbox = [2.28, 48.85, 2.30, 48.86]
    const geoData = JSONData.create({ ...geoJSONSnapshot, bbox })
    expect(getSnapshot(geoData).bbox).to.deep.equal(bbox)
  })

  it('should preserve the GeoJSON georeference_image', function () {
    const image = { url: 'https://foo.bar/image.tif', width: 2048, height: 1024 }
    const geoData = JSONData.create({ ...geoJSONSnapshot, georeference_image: image })
    expect(getSnapshot(geoData).georeference_image).to.deep.equal(image)
  })

  it('should preserve the GeoJSON view', function () {
    const view = { zoom: 11, rotation: 45 }
    const geoData = JSONData.create({ ...geoJSONSnapshot, view })
    expect(getSnapshot(geoData).view).to.deep.equal(view)
  })

  it('should load variable star data', function () {
    const variableStarData = JSONData.create(variableStar)
    const dataType = getType(variableStarData).name
    expect(dataType).to.equal('VariableStarPlots')
  })
})
