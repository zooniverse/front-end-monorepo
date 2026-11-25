export const MINIMUM_FIT_PAIRS = { similarity: 2, affine: 3 }

const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length

// A transform's matrix [a, b, tx, d, e, ty] places a photo pixel on the map: east = a*x + b*y + tx, north = d*x + e*y + ty.
export function applyPhotoTransform([a, b, tx, d, e, ty], [x, y]) {
  return [a * x + b * y + tx, d * x + e * y + ty]
}

export function invertPhotoTransform([a, b, tx, d, e, ty]) {
  const determinant = a * e - b * d
  if (!Number.isFinite(determinant) || Math.abs(determinant) < 1e-12) return null
  return [
    e / determinant, -b / determinant, (b * ty - e * tx) / determinant,
    -d / determinant, a / determinant, (d * tx - a * ty) / determinant
  ]
}

// A similarity fit shifts, turns and scales the photo. Photo pixels count down and the map counts up, so it has the form [a, b, tx, b, -a, ty].
function fitSimilarity(sum) {
  const size = sum(pair => pair.x * pair.x + pair.y * pair.y)
  // Pairs on one photo pixel say nothing about turn or scale.
  if (size <= 1e-9) return null
  const a = sum(pair => pair.x * pair.east - pair.y * pair.north) / size
  const b = sum(pair => pair.y * pair.east + pair.x * pair.north) / size
  return [a, b, b, -a]
}

// An affine fit can also stretch and shear the photo.
function fitAffine(sum) {
  const xx = sum(pair => pair.x * pair.x)
  const xy = sum(pair => pair.x * pair.y)
  const yy = sum(pair => pair.y * pair.y)
  const determinant = xx * yy - xy * xy
  // Pairs on one line fix the photo along that line only.
  if (determinant <= 1e-9 * xx * yy) return null
  const solve = (toX, toY) => [(toX * yy - toY * xy) / determinant, (toY * xx - toX * xy) / determinant]
  return [
    ...solve(sum(pair => pair.x * pair.east), sum(pair => pair.y * pair.east)),
    ...solve(sum(pair => pair.x * pair.north), sum(pair => pair.y * pair.north))
  ]
}

const FITS = { similarity: fitSimilarity, affine: fitAffine }

// The least squares fit through tie point pairs: { x, y } in photo pixels, coordinate in map units.
// Everything is measured from the pairs' middle, so the sums stay small and the shift falls out at the end.
export function fitPhotoTransform(pairs, method = 'similarity') {
  if (pairs.length < MINIMUM_FIT_PAIRS[method]) return null
  const middle = {
    x: mean(pairs.map(pair => pair.x)),
    y: mean(pairs.map(pair => pair.y)),
    east: mean(pairs.map(pair => pair.coordinate[0])),
    north: mean(pairs.map(pair => pair.coordinate[1]))
  }
  const centred = pairs.map(pair => ({
    x: pair.x - middle.x,
    y: pair.y - middle.y,
    east: pair.coordinate[0] - middle.east,
    north: pair.coordinate[1] - middle.north
  }))
  const sum = pick => centred.reduce((total, pair) => total + pick(pair), 0)
  const fitted = FITS[method](sum)
  if (!fitted) return null
  const [a, b, d, e] = fitted
  return [a, b, middle.east - a * middle.x - b * middle.y, d, e, middle.north - d * middle.x - e * middle.y]
}
