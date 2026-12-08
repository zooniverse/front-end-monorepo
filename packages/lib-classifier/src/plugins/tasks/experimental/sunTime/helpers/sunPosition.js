// Where the sun stands at a moment, seen from a place (NOAA solar calculator equations).

const RADIANS = Math.PI / 180
const J2000 = 2451545
const UNIX_EPOCH_JULIAN_DAY = 2440587.5
const MS_PER_DAY = 86400000
const MINUTES_PER_DAY = 1440

const sin = degrees => Math.sin(degrees * RADIANS)
const cos = degrees => Math.cos(degrees * RADIANS)
const wrap = (value, size) => ((value % size) + size) % size
const clamp = value => Math.max(-1, Math.min(1, value))

// The two things about the sun that depend on the moment alone, not on the place.
function solarTerms(date) {
  const julianDay = date.getTime() / MS_PER_DAY + UNIX_EPOCH_JULIAN_DAY
  const t = (julianDay - J2000) / 36525

  const meanLongitude = wrap(280.46646 + t * (36000.76983 + 0.0003032 * t), 360)
  const meanAnomaly = 357.52911 + t * (35999.05029 - 0.0001537 * t)
  const eccentricity = 0.016708634 - t * (0.000042037 + 0.0000001267 * t)
  const centre = sin(meanAnomaly) * (1.914602 - t * (0.004817 + 0.000014 * t)) +
    sin(2 * meanAnomaly) * (0.019993 - 0.000101 * t) +
    sin(3 * meanAnomaly) * 0.000289
  const omega = 125.04 - 1934.136 * t
  const apparentLongitude = meanLongitude + centre - 0.00569 - 0.00478 * sin(omega)
  const meanObliquity = 23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60
  const obliquity = meanObliquity + 0.00256 * cos(omega)

  // How far north or south of the equator the sun is overhead, in degrees.
  const declination = Math.asin(sin(obliquity) * sin(apparentLongitude)) / RADIANS

  // How many minutes a sundial runs ahead of a steady clock on this day.
  const y = Math.tan((obliquity / 2) * RADIANS) ** 2
  const equationOfTime = 4 * (
    y * sin(2 * meanLongitude) -
    2 * eccentricity * sin(meanAnomaly) +
    4 * eccentricity * y * sin(meanAnomaly) * cos(2 * meanLongitude) -
    0.5 * y * y * sin(4 * meanLongitude) -
    1.25 * eccentricity ** 2 * sin(2 * meanAnomaly)
  ) / RADIANS

  return { declination, equationOfTime }
}

export function equationOfTime(date) {
  return solarTerms(date).equationOfTime
}

// Azimuth is degrees clockwise from true north. Elevation is degrees above the horizon.
export default function sunPosition(date, latitude, longitude) {
  const { declination, equationOfTime } = solarTerms(date)

  const utcMinutes = wrap(date.getTime(), MS_PER_DAY) / 60000
  // A sundial at this longitude: 4 minutes for each degree east of Greenwich.
  const solarMinutes = wrap(utcMinutes + equationOfTime + 4 * longitude, MINUTES_PER_DAY)
  // Degrees the sky has turned since the sun was highest: 15 for each hour.
  const hourAngle = solarMinutes / 4 - 180

  const cosZenith = sin(latitude) * sin(declination) + cos(latitude) * cos(declination) * cos(hourAngle)
  const zenith = Math.acos(clamp(cosZenith)) / RADIANS
  const cosAzimuth = (sin(latitude) * cos(zenith) - sin(declination)) / (cos(latitude) * sin(zenith))
  const angle = Math.acos(clamp(cosAzimuth)) / RADIANS
  const azimuth = hourAngle > 0 ? wrap(angle + 180, 360) : wrap(540 - angle, 360)

  return { azimuth, elevation: 90 - zenith }
}
