import { Circle, Fill, Stroke, Style, Text } from 'ol/style'

// Distinguishable under the common colour vision deficiencies (Okabe-Ito, less its yellow).
export const TIE_POINT_COLORS = ['#D55E00', '#0072B2', '#009E73', '#CC79A7', '#E69F00', '#56B4E9']

const WHITE = '#ffffff'
const BLACK = '#000000'

export function isTiePointFeature(feature) {
  return typeof feature?.get?.('pair') === 'number'
}

export function getTiePointColor(pair) {
  return TIE_POINT_COLORS[(pair - 1) % TIE_POINT_COLORS.length]
}

export function countTiePoints(source) {
  return source.getFeatures().filter(isTiePointFeature).length
}

// The answer lists the pairs in the order they were placed, so it leaves out the pair number.
export function recordTiePoints(features) {
  const isPair = feature => typeof feature.properties?.pair === 'number'
  const pairs = features.filter(isPair)
    .sort((a, b) => a.properties.pair - b.properties.pair)
    .map(({ properties: { pair, ...properties }, ...feature }) => ({ ...feature, properties }))
  return [...features.filter(feature => !isPair(feature)), ...pairs]
}

// Closes the gap a deleted pair leaves: the pairs keep their order and count 1, 2, 3 again.
export function renumberTiePoints(source) {
  source.getFeatures()
    .filter(isTiePointFeature)
    .sort((a, b) => a.get('pair') - b.get('pair'))
    .forEach((feature, index) => {
      if (feature.get('pair') !== index + 1) feature.set('pair', index + 1)
    })
}

// A small dot marks the exact spot; the pair's number rides beside it so it never covers the spot.
// A pending half is drawn white inside until its other half is placed.
export function getTiePointStyle({ pair, isPending = false, isSelected = false }) {
  const color = getTiePointColor(pair)
  return new Style({
    image: new Circle({
      radius: isSelected ? 7 : 5,
      fill: new Fill({ color: isPending ? WHITE : color }),
      stroke: new Stroke({ color: isPending ? color : WHITE, width: isSelected ? 3 : 2 })
    }),
    text: new Text({
      text: String(pair),
      font: 'bold 13px sans-serif',
      offsetX: 14,
      offsetY: -14,
      padding: [2, 5, 1, 5],
      fill: new Fill({ color: isPending ? BLACK : WHITE }),
      stroke: isPending ? undefined : new Stroke({ color: BLACK, width: 2 }),
      backgroundFill: new Fill({ color: isPending ? WHITE : color }),
      backgroundStroke: new Stroke({ color: isPending ? color : WHITE, width: 2 })
    })
  })
}
