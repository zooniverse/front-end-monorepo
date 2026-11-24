import { types } from 'mobx-state-tree'
import countType from '../helpers/countType'

export const DEFAULT_MAX_PAIRS = 4

// A tie point pair matches a place on the map with a pixel on the subject's photo.
const TiePointTool = types
  .model('TiePointTool', {
    color: types.optional(types.string, ''),
    label: types.optional(types.string, ''),
    max: countType(DEFAULT_MAX_PAIRS),
    min: countType(0),
    // Offers to lay the photo over the map, placed by the pairs drawn so far.
    preview: types.optional(types.boolean, false),
    type: types.literal('TiePoint')
  })
  .views(self => ({
    get canCreate() {
      return self.max > 0
    }
  }))

export default TiePointTool
