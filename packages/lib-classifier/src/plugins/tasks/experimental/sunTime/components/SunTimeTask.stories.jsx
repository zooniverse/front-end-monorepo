import { MockTask } from '@stories/components'
import { observer } from 'mobx-react'
import { useEffect, useState } from 'react'
import SunTimeTask from './SunTimeTask'

// Upper Taylor Valley, Antarctica, on a day the sun never sets.
const PLACE = { date: '2014-12-12', latitude: -77.712975, longitude: 162.42092 }

function tasksFor(clock) {
  return {
    T0: {
      clock,
      strings: {
        help: '',
        instruction: 'Move the slider until the shadows on the map fall the same way as the shadows in the air photo.'
      },
      taskKey: 'T0',
      type: 'sunTime'
    }
  }
}

const UTC_TASKS = tasksFor('utc')
const SOLAR_TASKS = tasksFor('solar')
const TIME_ZONE_TASKS = tasksFor('Antarctica/McMurdo')

const round = value => Math.round(value * 100) / 100

// What the slider's place means: the moment in UTC, and where the sun stands then, from true north.
const SunReadout = observer(function SunReadout({ task }) {
  if (!task.sun) return null
  const { time, azimuth, elevation } = task.sun
  const readout = { time, azimuth: round(azimuth), elevation: round(elevation) }
  return <pre data-testid='sun-readout'>{JSON.stringify(readout, null, 2)}</pre>
})

// In the classifier the subject viewer tells the task its place. A story has no viewer, so this does.
function SubjectPlace({ place }) {
  const [task, setTask] = useState(null)
  useEffect(() => {
    const [sunTimeTask] = MockTask.store.workflowSteps.activeStepTasks
    sunTimeTask.setPlace(place)
    setTask(sunTimeTask)
  }, [place])
  return task && <SunReadout task={task} />
}

function Story({ place = PLACE, tasks }) {
  return (
    <>
      <MockTask tasks={tasks} />
      <SubjectPlace place={place} />
    </>
  )
}

export default {
  title: 'Tasks / SunTime',
  component: SunTimeTask
}

export const UTC = () => <Story tasks={UTC_TASKS} />

export const LocalSolarTime = () => <Story tasks={SOLAR_TASKS} />

export const TimeZone = () => <Story tasks={TIME_ZONE_TASKS} />

export const NoDate = () => <Story place={null} tasks={UTC_TASKS} />
