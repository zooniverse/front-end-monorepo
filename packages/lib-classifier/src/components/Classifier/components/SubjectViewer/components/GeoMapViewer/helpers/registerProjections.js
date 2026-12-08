import proj4 from 'proj4'
import { get as getProjection } from 'ol/proj'
import { register } from 'ol/proj/proj4'

// OL only ships EPSG:4326 and EPSG:3857; register the non-web-mercator CRS our COG tile layers and polar views use.
const PROJ4_DEFS = {
  'EPSG:26915': '+proj=utm +zone=15 +datum=NAD83 +units=m +no_defs',
  'EPSG:32758': '+proj=utm +zone=58 +south +datum=WGS84 +units=m +no_defs',
  'EPSG:3031': '+proj=stere +lat_0=-90 +lat_ts=-71 +lon_0=0 +k=1 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs'
}

// A view projection needs an extent; this is the NASA GIBS EPSG:3031 tile grid.
const EXTENTS = {
  'EPSG:3031': [-4194304, -4194304, 4194304, 4194304]
}

Object.entries(PROJ4_DEFS).forEach(([code, definition]) => proj4.defs(code, definition))
register(proj4)
Object.entries(EXTENTS).forEach(([code, extent]) => getProjection(code).setExtent(extent))
