import { types } from 'mobx-state-tree'
import countType from '../helpers/countType'

const SegmentedLineTool = types
  .model('SegmentedLineTool', {
    color: types.optional(types.string, ''),
    // Drag to draw: the line follows the pointer instead of taking one point per click.
    freehand: types.optional(types.boolean, false),
    label: types.optional(types.string, ''),
    max: countType(),
    max_vertices: countType(),
    min: countType(0),
    min_vertices: countType(2),
    type: types.literal('SegmentedLine')
  })

export default SegmentedLineTool
