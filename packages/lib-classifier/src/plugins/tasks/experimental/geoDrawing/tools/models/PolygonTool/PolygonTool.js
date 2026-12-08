import { types } from 'mobx-state-tree'
import countType from '../helpers/countType'

// Draws a closed area. Its settings mirror the segmented line's; an area needs at least 3 points.
const PolygonTool = types
  .model('PolygonTool', {
    color: types.optional(types.string, ''),
    // Drag to draw: the outline follows the pointer instead of taking one point per click.
    freehand: types.optional(types.boolean, false),
    label: types.optional(types.string, ''),
    max: countType(),
    max_vertices: countType(),
    min: countType(0),
    min_vertices: countType(3),
    type: types.literal('Polygon')
  })

export default PolygonTool
