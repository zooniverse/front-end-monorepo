import { types } from 'mobx-state-tree'
import { asArray } from 'ol/color'
import { Point as OLPoint } from 'ol/geom'
import Style from 'ol/style/Style'
import Fill from 'ol/style/Fill'
import Stroke from 'ol/style/Stroke'
import Circle from 'ol/style/Circle'

const DEFAULT_COLOR = '#007bff'
const FILL_OPACITY = 0.2

const Polygon = types
  .model('Polygon', {
    type: types.literal('Feature'),
    geometry: types.model({
      type: types.literal('Polygon'),
      coordinates: types.array(types.array(types.array(types.number)))
    }),
    properties: types.optional(types.frozen(), {})
  })
  .preProcessSnapshot((snapshot) => {
    if (snapshot == null) return snapshot
    const newSnapshot = Object.assign({}, snapshot, { type: 'Feature' })
    const newGeometry = newSnapshot.geometry || {}

    let coordinates = []
    if (typeof newGeometry.getType === 'function') {
      coordinates = newGeometry.getCoordinates?.() || []
    } else {
      coordinates = newGeometry.coordinates || []
    }

    newSnapshot.geometry = {
      type: newGeometry.type || newGeometry.getType?.() || 'Polygon',
      coordinates: Array.isArray(coordinates) ? coordinates : []
    }

    return newSnapshot
  })
  .views(self => ({
    // The outer ring's corners, each once: a ring repeats its first point to close.
    getCoordinates({ feature }) {
      const olCoordinates = feature?.getGeometry?.()?.getCoordinates?.()
      const rings = Array.isArray(olCoordinates) && olCoordinates.length > 0 ? olCoordinates : self.geometry.coordinates
      return (rings[0] ?? []).slice(0, -1)
    },

    // Only the tool that drew a polygon owns it. A subject's own polygon, such as its survey area, has no tool.
    getTool({ feature, geoDrawingTask }) {
      const toolIndex = feature?.get?.('toolIndex')
      return typeof toolIndex === 'number' ? geoDrawingTask?.tools?.[toolIndex] : undefined
    },

    getStyles({ feature, geoDrawingTask, isSelected = false }) {
      const tool = self.getTool({ feature, geoDrawingTask })
      if (!tool) return undefined
      const color = tool.color || DEFAULT_COLOR
      const [red, green, blue] = asArray(color)
      const styles = [new Style({
        fill: new Fill({ color: [red, green, blue, FILL_OPACITY] }),
        stroke: new Stroke({ color, width: isSelected ? 4 : 3 })
      })]

      if (isSelected) {
        self.getCoordinates({ feature }).forEach((coord) => {
          styles.push(new Style({
            geometry: new OLPoint(coord),
            image: new Circle({
              radius: 5,
              fill: new Fill({ color: 'white' }),
              stroke: new Stroke({ color, width: 2 })
            })
          }))
        })
      }

      return styles
    }
  }))

export default Polygon
