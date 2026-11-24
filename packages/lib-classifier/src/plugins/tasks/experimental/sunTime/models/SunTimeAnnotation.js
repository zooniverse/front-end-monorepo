import { types } from 'mobx-state-tree'
import Annotation from '../../../models/Annotation'

const SunTimeValue = types.model('SunTimeValue', {
  time: types.string,
  azimuth: types.number,
  elevation: types.number
})

const SunTime = types.model('SunTime', {
  taskType: types.literal('sunTime'),
  value: types.maybeNull(SunTimeValue)
})
  .views(self => ({
    get isComplete() {
      return self.value !== null
    }
  }))
  .actions(self => ({
    // The answer the slider opens on. It is not the volunteer's work, so leaving the page needs no warning.
    setDefault(value) {
      self.value = value
    }
  }))

const SunTimeAnnotation = types.compose('SunTimeAnnotation', Annotation, SunTime)

export default SunTimeAnnotation
