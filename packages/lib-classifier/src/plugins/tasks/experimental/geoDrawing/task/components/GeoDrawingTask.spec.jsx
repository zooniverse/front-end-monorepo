import { render, screen } from '@testing-library/react'
import { Grommet } from 'grommet'
import zooTheme from '@zooniverse/grommet-theme'
import { fromLonLat, transform } from 'ol/proj'
import '@components/Classifier/components/SubjectViewer/components/GeoMapViewer/helpers/registerProjections'

import GeoDrawingTask from './GeoDrawingTask'
import GeoDrawingTaskModel from '../models/GeoDrawingTask'

function buildLineStringTask(toolOverrides = {}) {
  return GeoDrawingTaskModel.create({
    activeToolIndex: 0,
    strings: {
      instruction: 'Draw',
      'tools.0.label': 'Segmented Line'
    },
    taskKey: 'T0',
    tools: [
      { color: '#E65252', label: 'Segmented Line', type: 'SegmentedLine', ...toolOverrides }
    ],
    type: 'geoDrawing'
  })
}

function renderTask(task) {
  return render(
    <Grommet theme={zooTheme}>
      <GeoDrawingTask task={task} />
    </Grommet>
  )
}

function setActiveFeature(task, geometryType = 'Point') {
  const coordinates = geometryType === 'Point' ? [0, 0] : [[0, 0], [1, 1]]
  task.setActiveFeature({
    geometry: { coordinates, type: geometryType },
    properties: {},
    type: 'Feature'
  })
  task.setActiveOlFeature({
    get: () => null,
    getGeometry: () => ({ getCoordinates: () => coordinates }),
    on: () => {},
    un: () => {}
  })
}

describe('Component > GeoDrawingTask', function () {
  describe('tool input status (shared InputStatus)', function () {
    it('no min + no max → "0 drawn"', function () {
      renderTask(buildLineStringTask())
      expect(screen.getByText('0 drawn')).to.exist
    })

    it('max only → "0 drawn (limit N)"', function () {
      renderTask(buildLineStringTask({ max: 4 }))
      expect(screen.getByText('0 drawn (limit 4)')).to.exist
    })

    it('min only → "0 drawn (at least N)"', function () {
      renderTask(buildLineStringTask({ min: 2 }))
      expect(screen.getByText('0 drawn (at least 2)')).to.exist
    })

    it('min + max → "0 drawn (at least N, limit M)"', function () {
      renderTask(buildLineStringTask({ min: 1, max: 3 }))
      expect(screen.getByText('0 drawn (at least 1, limit 3)')).to.exist
    })

    it('coerces Panoptes string snapshots (min/max) through MST', function () {
      renderTask(buildLineStringTask({ min: '1', max: '3' }))
      expect(screen.getByText('0 drawn (at least 1, limit 3)')).to.exist
    })

    it('renders one status per tool (multi-tool: Tool 0 bounded, Tool 1 unbounded)', function () {
      const task = GeoDrawingTaskModel.create({
        activeToolIndex: 0,
        strings: {
          'tools.0.label': 'Segmented Line',
          'tools.1.label': 'Segmented Line 2'
        },
        taskKey: 'T0',
        tools: [
          { color: '#E65252', label: 'Segmented Line', type: 'SegmentedLine', min: 1, max: 3 },
          { color: '#F1AE45', label: 'Segmented Line 2', type: 'SegmentedLine' }
        ],
        type: 'geoDrawing'
      })
      renderTask(task)
      expect(screen.getByText('0 drawn (at least 1, limit 3)')).to.exist
      expect(screen.getByText('0 drawn')).to.exist
      expect(screen.getByText('Segmented Line 2')).to.exist
    })
  })

  describe('selected feature card', function () {
    it('only renders for the active Point tool', function () {
      const lineTask = buildLineStringTask()
      setActiveFeature(lineTask, 'LineString')
      renderTask(lineTask)
      expect(screen.queryByText('Selected feature:')).to.equal(null)

      const pointTask = GeoDrawingTaskModel.create({
        activeToolIndex: 0,
        strings: {
          instruction: 'Select',
          'tools.0.label': 'Point'
        },
        taskKey: 'T1',
        tools: [
          { color: '#E65252', label: 'Point', type: 'Point' }
        ],
        type: 'geoDrawing'
      })
      setActiveFeature(pointTask)
      renderTask(pointTask)
      expect(screen.getByText('Selected feature:')).to.exist
    })

    function buildPointTaskAt (lonLat) {
      const task = GeoDrawingTaskModel.create({
        activeToolIndex: 0,
        strings: { instruction: 'Select', 'tools.0.label': 'Point' },
        taskKey: 'T1',
        tools: [{ color: '#E65252', label: 'Point', type: 'Point' }],
        type: 'geoDrawing'
      })
      task.setActiveFeature({ geometry: { coordinates: lonLat, type: 'Point' }, properties: {}, type: 'Feature' })
      task.setActiveOlFeature({
        get: () => null,
        getGeometry: () => ({ getCoordinates: () => fromLonLat(lonLat) }),
        on: () => {},
        un: () => {}
      })
      return task
    }

    it('tells apart points a few metres apart', function () {
      const { unmount } = renderTask(buildPointTaskAt([-91.95112, 47.56104]))
      const first = screen.getByText(/Longitude:/).textContent
      unmount()
      renderTask(buildPointTaskAt([-91.95045, 47.56104]))
      const second = screen.getByText(/Longitude:/).textContent
      expect(first).to.not.equal(second)
      expect(second).to.equal('Longitude: -91.95045°')
    })

    it('shows a coordinate of exactly zero as zero', function () {
      renderTask(buildPointTaskAt([0, 0]))
      expect(screen.getByText('Longitude: 0.00000°')).to.exist
      expect(screen.getByText('Latitude: 0.00000°')).to.exist
    })

    it('renders with a selected polygon in a polar view', function () {
      const task = buildLineStringTask()
      const ring = [[162.15, -77.75], [162.65, -77.75], [162.65, -77.69], [162.15, -77.75]]
        .map(lonLat => transform(lonLat, 'EPSG:4326', 'EPSG:3031'))
      task.setActiveOlFeature({
        get: () => null,
        getGeometry: () => ({ getType: () => 'Polygon', getCoordinates: () => [ring] }),
        on: () => {},
        un: () => {}
      })
      task.updateMapContext({ viewProjection: 'EPSG:3031' })
      expect(() => renderTask(task)).to.not.throw()
    })

    it('reads the selected point in the map view projection', function () {
      const pointTask = GeoDrawingTaskModel.create({
        activeToolIndex: 0,
        strings: { instruction: 'Select', 'tools.0.label': 'Point' },
        taskKey: 'T1',
        tools: [{ color: '#E65252', label: 'Point', type: 'Point' }],
        type: 'geoDrawing'
      })
      const polarCoordinates = transform([162.5, -77.6], 'EPSG:4326', 'EPSG:3031')
      pointTask.setActiveFeature({
        geometry: { coordinates: [162.5, -77.6], type: 'Point' },
        properties: {},
        type: 'Feature'
      })
      pointTask.setActiveOlFeature({
        get: () => null,
        getGeometry: () => ({ getCoordinates: () => polarCoordinates }),
        on: () => {},
        un: () => {}
      })
      pointTask.updateMapContext({ viewProjection: 'EPSG:3031' })
      renderTask(pointTask)
      expect(screen.getByText(/162\.50/)).to.exist
      expect(screen.getByText(/-77\.60/)).to.exist
    })
  })
})
