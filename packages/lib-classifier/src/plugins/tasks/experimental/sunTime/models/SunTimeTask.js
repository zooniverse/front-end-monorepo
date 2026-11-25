import cuid from 'cuid'
import { getRoot, types } from 'mobx-state-tree'
import Task from '../../../models/Task'
import SunTimeAnnotation from './SunTimeAnnotation'
import { clockToDate, dateToMinutes, DEFAULT_CLOCK, MINUTES_PER_DAY } from '../helpers/clock'
import sunPosition from '../helpers/sunPosition'

const MIDDAY = MINUTES_PER_DAY / 2
const round = value => Math.round(value * 100) / 100

const SunTime = types
  .model('SunTime', {
    annotation: types.safeReference(SunTimeAnnotation),
    clock: types.optional(types.string, DEFAULT_CLOCK),
    preview: types.optional(types.boolean, false),
    type: types.literal('sunTime')
  })
  .volatile(() => ({
    // The subject's date ('YYYY-MM-DD') and where it is: { date, latitude, longitude }.
    place: null
  }))
  .views(self => ({
    defaultAnnotation(id = cuid()) {
      return SunTimeAnnotation.create({
        id,
        task: self.taskKey,
        taskType: self.type
      })
    },

    // One place on the slider: the moment, and where the sun stood from true north.
    sunAt(minutes) {
      if (!self.place) return null
      const { date, latitude, longitude } = self.place
      const time = clockToDate({ clock: self.clock, date, longitude, minutes })
      return { time: time.toISOString(), ...sunPosition(time, latitude, longitude) }
    },

    // The answer a volunteer gives by leaving the slider there.
    answerAt(minutes) {
      const sun = self.sunAt(minutes)
      return sun && { time: sun.time, azimuth: round(sun.azimuth), elevation: round(sun.elevation) }
    },

    // Where the slider stands, in minutes past 12:00 am on the subject's date.
    get minutes() {
      const time = getRoot(self)?.classifications?.annotation?.(self)?.value?.time
      if (!time || !self.place) return MIDDAY
      const { date, longitude } = self.place
      return dateToMinutes({ clock: self.clock, date, longitude, time })
    },

    get sun() {
      return self.sunAt(self.minutes)
    }
  }))
  .actions(self => ({
    setPlace(place) {
      self.place = place
    }
  }))

const SunTimeTask = types.compose('SunTimeTask', Task, SunTime)

export default SunTimeTask
