import { equationOfTime } from './sunPosition'

// The clock the time slider counts in:
//   'utc'   - Coordinated Universal Time.
//   'solar' - a sundial at the subject: 12:00 pm is when the sun is highest.
//   any IANA time zone name, such as 'Antarctica/McMurdo' - the wall clock in that place.
export const DEFAULT_CLOCK = 'utc'

export const MINUTES_PER_DAY = 1440
const MS_PER_MINUTE = 60000

const utcMidnight = date => new Date(`${date}T00:00:00Z`).getTime()

function zoneOffset(zone, instant) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric'
  }).formatToParts(instant)
  const part = type => Number(parts.find(part => part.type === type).value)
  const wallClock = Date.UTC(part('year'), part('month') - 1, part('day'), part('hour'), part('minute'))
  return (wallClock - instant.getTime()) / MS_PER_MINUTE
}

// How many minutes the clock runs ahead of UTC on a date ('YYYY-MM-DD'), read at midday.
export function clockOffset(clock, date, longitude) {
  const midday = new Date(utcMidnight(date) + (MINUTES_PER_DAY / 2) * MS_PER_MINUTE)
  if (clock === 'utc') return 0
  if (clock === 'solar') return 4 * longitude + equationOfTime(midday)
  return zoneOffset(clock, midday)
}

// The moment the clock reads `minutes` past 12:00 am on a date.
export function clockToDate({ clock, date, longitude, minutes }) {
  const offset = clockOffset(clock, date, longitude)
  return new Date(utcMidnight(date) + Math.round((minutes - offset) * MS_PER_MINUTE))
}

// How many minutes past 12:00 am on a date the clock reads at a moment.
export function dateToMinutes({ clock, date, longitude, time }) {
  const offset = clockOffset(clock, date, longitude)
  return Math.round((new Date(time).getTime() - utcMidnight(date)) / MS_PER_MINUTE + offset)
}

export function formatMinutes(minutes, locale) {
  return new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' })
    .format(new Date(minutes * MS_PER_MINUTE))
    .replace(/\s+/g, ' ')
    .toLowerCase()
}

export function formatDate(date, locale) {
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(utcMidnight(date)))
}
