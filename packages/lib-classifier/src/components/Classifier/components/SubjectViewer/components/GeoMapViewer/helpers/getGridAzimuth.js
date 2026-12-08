import { transform } from 'ol/proj'

const NORTH_STEP_DEGREES = 0.001

// A compass bearing (degrees clockwise from true north) as the map draws it at a place:
// degrees clockwise from the top of the map. The two differ wherever the map's "up" is not north.
export default function getGridAzimuth(azimuth, [longitude, latitude], projection) {
  const [x, y] = transform([longitude, latitude], 'EPSG:4326', projection)
  const [northX, northY] = transform([longitude, latitude + NORTH_STEP_DEGREES], 'EPSG:4326', projection)
  const north = Math.atan2(northX - x, northY - y) * 180 / Math.PI
  return (((azimuth + north) % 360) + 360) % 360
}
