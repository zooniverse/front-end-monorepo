// A path tool draws a shape from a run of points: an open line, or a closed area.
const PATH_GEOMETRY_BY_TOOL = {
  SegmentedLine: 'LineString',
  Polygon: 'Polygon'
}

export function isPathTool(toolType) {
  return toolType in PATH_GEOMETRY_BY_TOOL
}

export function getPathGeometryType(toolType) {
  return PATH_GEOMETRY_BY_TOOL[toolType]
}

// A line is always a path. A polygon is one only when a tool drew it: a subject's own polygon,
// such as its survey area, carries no toolIndex and stays out of editing, deleting and counting.
export function isPathFeature(feature) {
  const geometryType = feature?.getGeometry?.()?.getType?.()
  if (geometryType === 'LineString') return true
  return geometryType === 'Polygon' && typeof feature.get?.('toolIndex') === 'number'
}

// A line's points, or a polygon's corners each once (a ring repeats its first point to close).
export function getPathVertices(feature) {
  const geometry = feature?.getGeometry?.()
  const coordinates = geometry?.getCoordinates?.() ?? []
  return geometry?.getType?.() === 'Polygon' ? (coordinates[0] ?? []).slice(0, -1) : coordinates
}

export function setPathVertices(feature, vertices) {
  const geometry = feature.getGeometry()
  geometry.setCoordinates(geometry.getType() === 'Polygon' ? [[...vertices, vertices[0]]] : vertices)
}
