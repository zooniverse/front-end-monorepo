import SunTimeTask from '@plugins/tasks/experimental/sunTime'

describe('Model > SunTimeTask', function () {
  const sunTimeTask = {
    strings: {
      instruction: 'What time was the photo taken?'
    },
    taskKey: 'T0',
    type: 'sunTime'
  }
  const place = { date: '2014-12-12', latitude: -77.712975, longitude: 162.42092 }

  it('should exist', function () {
    const task = SunTimeTask.TaskModel.create(sunTimeTask)
    expect(task).to.exist
    expect(task).to.be.an('object')
  })

  it('should error for invalid tasks', function () {
    expect(() => SunTimeTask.TaskModel.create({ ...sunTimeTask, type: 'single' })).to.throw()
  })

  it('should count in UTC unless the task names another clock', function () {
    expect(SunTimeTask.TaskModel.create(sunTimeTask).clock).to.equal('utc')
    expect(SunTimeTask.TaskModel.create({ ...sunTimeTask, clock: 'solar' }).clock).to.equal('solar')
  })

  it('should offer the photo preview only when the task asks for it', function () {
    expect(SunTimeTask.TaskModel.create(sunTimeTask).preview).to.equal(false)
    expect(SunTimeTask.TaskModel.create({ ...sunTimeTask, preview: true }).preview).to.equal(true)
  })

  describe('Views > defaultAnnotation', function () {
    it('should be a valid annotation with no answer yet', function () {
      const annotation = SunTimeTask.TaskModel.create(sunTimeTask).defaultAnnotation()
      expect(annotation.id).to.exist
      expect(annotation.task).to.equal('T0')
      expect(annotation.taskType).to.equal('sunTime')
      expect(annotation.value).to.equal(null)
      expect(annotation.isComplete).to.equal(false)
    })
  })

  describe('without a place', function () {
    it('should have no sun and no answer', function () {
      const task = SunTimeTask.TaskModel.create(sunTimeTask)
      expect(task.sun).to.equal(null)
      expect(task.answerAt(150)).to.equal(null)
    })
  })

  describe('with a place', function () {
    let task

    before(function () {
      task = SunTimeTask.TaskModel.create(sunTimeTask)
      task.setPlace(place)
    })

    it('should open at 12:00 pm', function () {
      expect(task.minutes).to.equal(720)
      expect(task.sun.time).to.equal('2014-12-12T12:00:00.000Z')
    })

    it('should answer with the moment and the sun from true north, to 2 decimals', function () {
      expect(task.answerAt(150)).to.deep.equal({
        time: '2014-12-12T02:30:00.000Z',
        azimuth: 335.83,
        elevation: 34.39
      })
    })

    it('should store the answer on its annotation', function () {
      const annotation = task.defaultAnnotation()
      annotation.update(task.answerAt(150))
      expect(annotation.value.time).to.equal('2014-12-12T02:30:00.000Z')
      expect(annotation.isComplete).to.equal(true)
    })

    it('should give the same moment a different reading on a different clock', function () {
      const solar = SunTimeTask.TaskModel.create({ ...sunTimeTask, clock: 'solar' })
      solar.setPlace(place)
      expect(solar.answerAt(150).time).to.not.equal(task.answerAt(150).time)
    })
  })
})
