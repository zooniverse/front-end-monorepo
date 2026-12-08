import { clockOffset, clockToDate, dateToMinutes, DEFAULT_CLOCK, formatDate, formatMinutes } from './clock'

const DATE = '2014-12-12'
const LONGITUDE = 162.42092

describe('Tasks > SunTime > helpers > clock', function () {
  it('counts in UTC unless told otherwise', function () {
    expect(DEFAULT_CLOCK).to.equal('utc')
  })

  describe('utc', function () {
    it('reads 2:30 am as 02:30 UTC', function () {
      const time = clockToDate({ clock: 'utc', date: DATE, longitude: LONGITUDE, minutes: 150 })
      expect(time.toISOString()).to.equal('2014-12-12T02:30:00.000Z')
    })

    it('ends the day at 12:00 am the next day', function () {
      const time = clockToDate({ clock: 'utc', date: DATE, longitude: LONGITUDE, minutes: 1440 })
      expect(time.toISOString()).to.equal('2014-12-13T00:00:00.000Z')
    })
  })

  describe('a time zone', function () {
    it('runs 13 hours ahead of UTC at McMurdo in December', function () {
      expect(clockOffset('Antarctica/McMurdo', DATE, LONGITUDE)).to.equal(780)
    })

    it('reads 3:30 pm at McMurdo as 02:30 UTC', function () {
      const time = clockToDate({ clock: 'Antarctica/McMurdo', date: DATE, longitude: LONGITUDE, minutes: 930 })
      expect(time.toISOString()).to.equal('2014-12-12T02:30:00.000Z')
    })
  })

  describe('solar', function () {
    it('runs ahead of UTC by 4 minutes for each degree east, plus the equation of time', function () {
      expect(clockOffset('solar', DATE, LONGITUDE)).to.be.closeTo(4 * LONGITUDE + 6.6, 0.3)
    })

    it('reads 12:00 pm as the moment the sun is highest', function () {
      const time = clockToDate({ clock: 'solar', date: DATE, longitude: 0, minutes: 720 })
      expect(time.toISOString().slice(0, 16)).to.equal('2014-12-12T11:53')
    })
  })

  it('reads a moment back as the minutes it was made from, on every clock', function () {
    ;['utc', 'solar', 'Antarctica/McMurdo'].forEach((clock) => {
      const time = clockToDate({ clock, date: DATE, longitude: LONGITUDE, minutes: 435 })
      expect(dateToMinutes({ clock, date: DATE, longitude: LONGITUDE, time: time.toISOString() })).to.equal(435)
    })
  })

  it('writes minutes as a time of day', function () {
    expect(formatMinutes(0, 'en')).to.equal('12:00 am')
    expect(formatMinutes(150, 'en')).to.equal('2:30 am')
    expect(formatMinutes(870, 'en')).to.equal('2:30 pm')
    expect(formatMinutes(1440, 'en')).to.equal('12:00 am')
  })

  it('writes the date in words', function () {
    expect(formatDate(DATE, 'en-GB')).to.equal('12 December 2014')
  })
})
