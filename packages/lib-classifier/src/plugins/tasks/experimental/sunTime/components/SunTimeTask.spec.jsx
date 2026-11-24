import { fireEvent, render, screen } from '@testing-library/react'

import SunTimeTask from './SunTimeTask'
import { default as Task } from '@plugins/tasks/experimental/sunTime'

describe('SunTimeTask', function () {
  const snapshot = {
    strings: {
      instruction: 'What time was the photo taken?'
    },
    taskKey: 'T0',
    type: 'sunTime'
  }
  const place = { date: '2014-12-12', latitude: -77.712975, longitude: 162.42092 }

  function setup(taskSnapshot = snapshot, taskPlace = place) {
    const task = Task.TaskModel.create(taskSnapshot)
    task.setPlace(taskPlace)
    const annotation = task.defaultAnnotation()
    render(<SunTimeTask annotation={annotation} task={task} />)
    return { annotation, task }
  }

  it('should show the instruction', function () {
    setup()
    expect(screen.getByText('What time was the photo taken?')).to.exist
  })

  it('should show one slider through the day in 5 minute steps', function () {
    setup()
    const slider = screen.getByRole('slider', { name: 'Time of day' })
    expect(slider.min).to.equal('0')
    expect(slider.max).to.equal('1440')
    expect(slider.step).to.equal('5')
  })

  it('should open at 12:00 pm', function () {
    setup()
    const slider = screen.getByRole('slider', { name: 'Time of day' })
    expect(slider.value).to.equal('720')
    expect(slider.getAttribute('aria-valuetext')).to.equal('12:00 pm')
  })

  it('should show the date and name the clock', function () {
    setup()
    expect(screen.getByText(/December/)).to.exist
    expect(screen.getByText('Clock: UTC')).to.exist
  })

  it('should name another clock when the task counts in it', function () {
    setup({ ...snapshot, clock: 'solar' })
    expect(screen.getByText('Clock: Local solar time')).to.exist
  })

  it('should name a time zone as it is written', function () {
    setup({ ...snapshot, clock: 'Antarctica/McMurdo' })
    expect(screen.getByText('Clock: Antarctica/McMurdo')).to.exist
  })

  it('should answer 12:00 pm before the slider moves', function () {
    const { annotation } = setup()
    expect(annotation.value.time).to.equal('2014-12-12T12:00:00.000Z')
  })

  it('should not count the opening answer as work in progress', function () {
    const { annotation } = setup()
    expect(annotation._inProgress).to.equal(false)
    fireEvent.change(screen.getByRole('slider', { name: 'Time of day' }), { target: { value: '150' } })
    expect(annotation._inProgress).to.equal(true)
  })

  it('should answer with a time when the slider moves', function () {
    const { annotation } = setup()
    fireEvent.change(screen.getByRole('slider', { name: 'Time of day' }), { target: { value: '150' } })
    expect(annotation.value.time).to.equal('2014-12-12T02:30:00.000Z')
    expect(annotation.value.azimuth).to.be.closeTo(335.83, 0.01)
    expect(annotation.value.elevation).to.be.closeTo(34.39, 0.01)
  })

  it('should say so when the subject has no date', function () {
    setup(snapshot, null)
    expect(screen.queryByRole('slider')).to.equal(null)
    expect(screen.getByText(/no date/)).to.exist
  })
})
