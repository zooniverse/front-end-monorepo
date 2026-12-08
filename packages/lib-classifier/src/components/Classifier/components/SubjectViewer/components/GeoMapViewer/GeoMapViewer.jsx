import { Box } from 'grommet'
import { observer } from 'mobx-react'
import { arrayOf, bool, func, number, shape, string } from 'prop-types'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import styled from 'styled-components'
import GeoJSON from 'ol/format/GeoJSON'
import throttle from 'lodash/throttle'
import { unByKey } from 'ol/Observable'
import { transform } from 'ol/proj'

import sunPosition from '@plugins/tasks/experimental/sunTime/helpers/sunPosition'
import { useTranslation } from '@translations/i18n'
import CoordinateInput from './components/CoordinateInput'
import LayerControl from './components/LayerControl'
import MeasureButton from './components/MeasureButton'
import OverlayLayerControl from './components/OverlayLayerControl'
import PaneControls from './components/PaneControls'
import PaneDivider, { clampSplit } from './components/PaneDivider'
import PaneLabel from './components/PaneLabel'
import PhotoPane, { getTransformRotation } from './components/PhotoPane'
import PhotoPreviewControl from './components/PhotoPreviewControl'
import RecenterButton from './components/RecenterButton'
import ResetButton from './components/ResetButton'
import RotateButton from './components/RotateButton'
import TileLoadStatus from './components/TileLoadStatus'
import UnitSelect, { UNIT_OPTIONS } from './components/UnitSelect'
import ZoomInButton from './components/ZoomInButton'
import ZoomOutButton from './components/ZoomOutButton'
import { geoJSONOptions, ROTATION_STEP_DEGREES, ZOOM_ANIMATION_DURATION_MS } from './helpers/constants'
import { DEFAULT_LIGHTING } from './helpers/createTileLayer'
import getGridAzimuth from './helpers/getGridAzimuth'
import getViewportBbox from './helpers/getViewportBbox'
import loadGeoJSON from './helpers/loadGeoJSON'
import { clearSelectedFeature, fitViewToExtent } from './helpers/mapSelection'
import { fitPhotoTransform, MINIMUM_FIT_PAIRS } from './helpers/photoTransform'
import resolveViewConfig, { CODE_VIEW_DEFAULTS, subjectViewTier } from './helpers/resolveViewConfig'
import { recordTiePoints } from './helpers/tiePoints'
import { rotateView, zoomView } from './helpers/viewActions'

import useLinkedViews from './hooks/useLinkedViews'
import useMapCursor from './hooks/useMapCursor'
import useMapInteractions from './hooks/useMapInteractions'
import useMapSelection from './hooks/useMapSelection'
import useOLMap, { isUsableOverlayDescriptor } from './hooks/useOLMap'
import usePhotoOverlay from './hooks/usePhotoOverlay'
import useSelectionLayer from './hooks/useSelectionLayer'
import useTiePoints from './hooks/useTiePoints'
import useTileLoadStatus from './hooks/useTileLoadStatus'
import useZoomLimits from './hooks/useZoomLimits'

const StyledBox = styled(Box)`
  position: relative;

  .ol-measure-tooltip {
    background: rgba(0, 0, 0, 0.75);
    border-radius: 4px;
    color: white;
    cursor: default;
    font-size: 12px;
    padding: 4px 8px;
    user-select: none;
  }

  .ol-measure-tooltip.hidden { display: none; }
  .ol-measure-tooltip-static { background: #ffcc33; color: #000; }
`

const Panes = styled.div`
  display: grid;
  gap: 8px;
  grid-auto-columns: minmax(0, 1fr);
  grid-auto-flow: column;
  height: 100%;
  min-height: 400px;
`

const MapPane = styled.div`
  min-height: 400px;
  position: relative;
`

const MapContainer = styled.div`
  height: 100%;
  min-height: 400px;
  width: 100%;
`

function sanitizeProperties(properties = {}) {
  return Object.fromEntries(
    Object.entries(properties).filter(([key, value]) => (
      key !== 'geometry' && typeof value !== 'function' && value !== undefined
    ))
  )
}

const EMPTY_TILE_LAYERS = []
const EMPTY_OVERLAY_LAYERS = []
const DEFAULT_PREVIEW_OPACITY = 0.6
const DEFAULT_CONTROLS = { units: true, defaultUnit: 'meters', coordinateSearch: true, measure: true }
const EMPTY_PANE_LABELS = {}
const DEFAULT_SPLIT = 50

// The workflow may turn a control off or pick the starting unit; anything it leaves out keeps the default.
function resolveControls(controls = {}) {
  const resolved = { ...DEFAULT_CONTROLS }
  Object.keys(DEFAULT_CONTROLS).forEach((key) => {
    if (typeof controls[key] === typeof DEFAULT_CONTROLS[key]) resolved[key] = controls[key]
  })
  if (!UNIT_OPTIONS.includes(resolved.defaultUnit)) resolved.defaultUnit = DEFAULT_CONTROLS.defaultUnit
  return resolved
}

// Where the sun stood at the subject's time, when the subject gives one.
function getSubjectSun(geoJSON) {
  const time = new Date(geoJSON?.lighting?.time)
  const [west, south, east, north] = geoJSON?.bbox ?? []
  if (![time.getTime(), west, south, east, north].every(Number.isFinite)) return null
  const place = { latitude: (south + north) / 2, longitude: (west + east) / 2 }
  return { sun: sunPosition(time, place.latitude, place.longitude), place }
}

function GeoMapViewer({
  controls = undefined,
  geoDrawingTask,
  geoJSON = undefined,
  onFeaturesChange = undefined,
  onMapExtentChange = undefined,
  onMapReady = undefined,
  onSelectedFeatureChange = undefined,
  overlayLayers = EMPTY_OVERLAY_LAYERS,
  paneLabels = EMPTY_PANE_LABELS,
  photoGeoJSON = undefined,
  projection = undefined,
  split = DEFAULT_SPLIT,
  sunTimeTask = undefined,
  tileLayers = EMPTY_TILE_LAYERS,
  viewConfig = undefined
}) {
  const shownControls = useMemo(() => resolveControls(controls), [controls])
  const [isMeasureModeActive, setIsMeasureModeActive] = useState(false)
  const [selectedUnit, setSelectedUnit] = useState(shownControls.defaultUnit)
  const [currentLayerIndex, setCurrentLayerIndex] = useState(() => {
    const index = tileLayers.findIndex(tileLayer => tileLayer?.default)
    return index >= 0 ? index : 0
  })
  const { t } = useTranslation('components')

  const containerRef = useRef()

  const hasGeoDrawingTask = !!(geoDrawingTask && geoDrawingTask.tools.length > 0)
  const activeToolType = geoDrawingTask?.activeTool?.type
  // Subject features are only auto-selected when no tool can still accept a newly drawn
  // feature. A tool's static canCreate ignores drawn count, so a subject-seeded feature that
  // already fills a tool's max (e.g. max: 1, 1 seeded) would otherwise never get auto-selected.
  // Count against the subject's own geoJSON (not the annotation, which may not be
  // initialized yet) so this is correct on the very first render.
  const subjectGeoJSONFeatures = geoJSON?.features ?? []
  const autoSelect = !geoDrawingTask?.tools?.some((tool, index) => {
    if (!tool.canCreate) return false
    const seededCount = subjectGeoJSONFeatures.filter((feature) => (
      geoDrawingTask.getToolIndexForFeature(feature) === index
    )).length
    return seededCount < tool.max
  })


  const usableOverlayLayers = useMemo(() => overlayLayers.filter(isUsableOverlayDescriptor), [overlayLayers])
  // Sparse boolean[] keyed by overlay index; undefined means visible.
  const [overlayVisibility, setOverlayVisibility] = useState([])

  const resolvedView = useMemo(() => (
    resolveViewConfig(CODE_VIEW_DEFAULTS, { projection }, viewConfig, subjectViewTier(geoJSON))
  ), [projection, viewConfig, geoJSON])

  const { map, source, layer, scaleLine, baseLayer, overlays } = useOLMap(containerRef, tileLayers, overlayLayers, resolvedView.projection, currentLayerIndex)
  const { atMaxZoom, atMinZoom } = useZoomLimits(map)
  const tileLoadStatus = useTileLoadStatus(baseLayer)

  const { select, translate } = useMapSelection({
    map,
    source,
    layer,
    geoDrawingTask,
    hasGeoDrawingTask,
    isMeasureModeActive,
    onSelectedFeatureChange
  })

  const { draw, modify, moveToClick, pointDraw, measure } = useMapInteractions({
    map,
    source,
    layer,
    scaleLine,
    select,
    translate,
    geoDrawingTask,
    hasGeoDrawingTask,
    isMeasureModeActive,
    setIsMeasureModeActive,
    selectedUnit,
    containerRef,
    t
  })

  useSelectionLayer({
    map,
    source,
    layer,
    select,
    geoDrawingTask,
    hasGeoDrawingTask,
    ariaLabel: t('SubjectViewer.GeoMapViewer.DeleteOverlay.ariaLabel')
  })

  const isTiePointToolActive = activeToolType === 'TiePoint'
  const [isPreviewShown, setIsPreviewShown] = useState(false)
  const [previewOpacity, setPreviewOpacity] = useState(DEFAULT_PREVIEW_OPACITY)
  const tiePoints = useTiePoints({
    map,
    source,
    layer,
    select,
    geoDrawingTask,
    isActive: isTiePointToolActive && !isMeasureModeActive
  })

  // The photo is placed by the pairs drawn so far, or by the subject's own transform until there are enough.
  const photoUrl = photoGeoJSON?.image?.url
  const photoTransform = photoGeoJSON?.transform
  const subjectMatrix = photoTransform?.projection === resolvedView.projection ? photoTransform.matrix : undefined
  const transformMethod = geoDrawingTask?.activeTool?.transform_method
  const placement = useMemo(() => {
    const fitted = fitPhotoTransform(tiePoints.pairs, transformMethod)
    if (fitted) return { from: 'pairs', matrix: fitted }
    return subjectMatrix ? { from: 'subject', matrix: subjectMatrix } : null
  }, [tiePoints.pairs, transformMethod, subjectMatrix])
  const toolOffersPreview = !!photoUrl && isTiePointToolActive && !!geoDrawingTask.activeTool.preview
  const offersPreview = toolOffersPreview || (!!photoUrl && !!sunTimeTask?.preview)

  // The share of the width the map takes beside the photo. Each new subject starts from the workflow's split.
  const startSplit = clampSplit(Number.isFinite(split) ? split : DEFAULT_SPLIT)
  const [mapShare, setMapShare] = useState(startSplit)
  useEffect(() => setMapShare(startSplit), [photoUrl, startSplit])
  const resetMapShare = useCallback(() => setMapShare(startSplit), [startSplit])

  // A photo that comes already placed on the map moves with the map.
  const [photoView, setPhotoView] = useState(null)
  useLinkedViews({ map, photo: photoView, matrix: offersPreview ? subjectMatrix : undefined })

  useEffect(() => {
    if (!placement || !offersPreview) setIsPreviewShown(false)
  }, [placement, offersPreview])

  usePhotoOverlay({
    map,
    url: photoUrl,
    matrix: placement?.matrix,
    opacity: previewOpacity,
    isShown: isPreviewShown && offersPreview
  })

  useMapCursor({
    map,
    layer,
    select,
    draw,
    modify,
    moveToClick,
    pointDraw: isTiePointToolActive ? tiePoints.placer : pointDraw,
    geoDrawingTask,
    hasGeoDrawingTask,
    activeToolType,
    isMeasureModeActive
  })

  useEffect(() => {
    if (map && onMapReady) onMapReady(map)
  }, [map, onMapReady])

  useEffect(() => {
    overlays.forEach((overlayLayer, index) => overlayLayer.setVisible(overlayVisibility[index] !== false))
  }, [overlays, overlayVisibility])

  // A time task puts the sun where it stood at the chosen time, and a subject may bring its photo's sun.
  // Both count from true north; the map draws the sun in its own frame.
  const subjectSun = useMemo(() => getSubjectSun(geoJSON), [geoJSON])
  const sun = sunTimeTask?.sun ?? subjectSun?.sun
  const sunPlace = sunTimeTask?.place ?? subjectSun?.place
  const drawnLighting = useMemo(() => {
    if (!map || !sun || !sunPlace) return DEFAULT_LIGHTING
    const position = [sunPlace.longitude, sunPlace.latitude]
    return {
      ...DEFAULT_LIGHTING,
      azimuth: getGridAzimuth(sun.azimuth, position, map.getView().getProjection()),
      elevation: sun.elevation
    }
  }, [map, sun, sunPlace])

  useEffect(() => {
    if (baseLayer?.get('hillshade')) baseLayer.updateStyleVariables(drawnLighting)
  }, [baseLayer, drawnLighting])

  const handleOverlayToggle = useCallback((index, visible) => {
    setOverlayVisibility((current) => {
      const next = current.slice()
      next[index] = visible
      return next
    })
  }, [])

  const previousLayerIndexRef = useRef(currentLayerIndex)
  useEffect(() => {
    if (previousLayerIndexRef.current === currentLayerIndex) return
    previousLayerIndexRef.current = currentLayerIndex
    clearSelectedFeature(select)
  }, [select, currentLayerIndex])

  useEffect(() => {
    geoDrawingTask?.updateMapContext?.({ activeLayerIndex: currentLayerIndex })
  }, [geoDrawingTask, currentLayerIndex])

  useEffect(() => {
    if (!map) return
    geoDrawingTask?.updateMapContext?.({ viewProjection: map.getView().getProjection().getCode() })
  }, [map, geoDrawingTask])

  useEffect(() => {
    if (!map || !geoDrawingTask?.updateMapContext) return undefined
    function reportViewportBbox() {
      geoDrawingTask.updateMapContext({ viewportBbox: getViewportBbox(map) })
    }
    reportViewportBbox()
    const key = map.on('moveend', reportViewportBbox)
    return () => unByKey(key)
  }, [map, geoDrawingTask])

  // A ref, so a new task object never re-runs loadGeoJSON and wipes the volunteer's marks.
  const geoDrawingTaskRef = useRef(geoDrawingTask)
  geoDrawingTaskRef.current = geoDrawingTask
  useEffect(() => {
    const subjectExtent = loadGeoJSON({ map, source, select, measure, data: geoJSON, autoSelect, viewConfig: resolvedView })
    if (subjectExtent) geoDrawingTaskRef.current?.updateMapContext?.({ subjectExtent })
  }, [map, source, select, measure, geoJSON, autoSelect, resolvedView])

  useEffect(() => {
    if (!source || !onFeaturesChange) return undefined
    const format = new GeoJSON()
    function emit() {
      const collection = format.writeFeaturesObject(source.getFeatures(), geoJSONOptions(map))
      onFeaturesChange({
        type: 'FeatureCollection',
        features: recordTiePoints(collection.features?.map((feature) => ({
          ...feature,
          properties: sanitizeProperties(feature.properties || {})
        })) || [])
      })
    }
    const keys = [
      source.on('addfeature', emit),
      source.on('removefeature', emit),
      source.on('changefeature', emit)
    ]
    return () => keys.forEach(unByKey)
  }, [map, source, onFeaturesChange])

  useEffect(() => {
    if (!map || !onMapExtentChange) return undefined
    function emit() {
      const view = map.getView()
      const extent = view.calculateExtent()
      onMapExtentChange({
        widthMeters: extent[2] - extent[0],
        heightMeters: extent[3] - extent[1],
        resolution: view.getResolution()
      })
    }
    emit()
    const throttled = throttle(emit, ZOOM_ANIMATION_DURATION_MS)
    const key = map.on('moveend', throttled)
    return () => {
      unByKey(key)
      throttled.cancel()
    }
  }, [map, onMapExtentChange])

  const handleRecenter = useCallback(() => {
    if (!map || !source) return
    const extent = map.get('subjectExtent') || (source.getFeatures().length > 0 ? source.getExtent() : null)
    if (!extent) return
    map.getView().setRotation(((resolvedView.rotation ?? 0) * Math.PI) / 180)
    fitViewToExtent(map, extent, ZOOM_ANIMATION_DURATION_MS, resolvedView.zoom, resolvedView.maxFitZoom)
  }, [map, source, resolvedView])

  const handleReset = useCallback(() => {
    if (!map || !source || !geoJSON) return
    setIsMeasureModeActive(false)
    loadGeoJSON({ map, source, select, measure, data: geoJSON, autoSelect, viewConfig: resolvedView })
  }, [map, source, select, measure, geoJSON, autoSelect, resolvedView])

  const handleZoom = useCallback((delta) => {
    if (map) zoomView(map.getView(), delta)
  }, [map])

  const handleRotate = useCallback((degrees) => {
    if (map) rotateView(map.getView(), degrees)
  }, [map])

  const handleToggleMeasureMode = useCallback(() => {
    setIsMeasureModeActive((active) => {
      if (!active) draw?.abortDrawing()
      return !active
    })
  }, [draw])

  const handleCoordinateGo = useCallback(({ latitude, longitude }) => {
    if (!map) return
    const { dataProjection, featureProjection } = geoJSONOptions(map)
    const coords = transform([longitude, latitude], dataProjection, featureProjection)
    const view = map.getView()
    const target = Math.max(view.getZoom() ?? 0, 14)
    view.cancelAnimations()
    view.animate({ center: coords, zoom: target, duration: ZOOM_ANIMATION_DURATION_MS })
  }, [map])

  return (
    <StyledBox forwardedAs='section' fill>
      <Panes
        style={photoGeoJSON?.image ? {
          gap: 0,
          gridTemplateColumns: `minmax(0, ${mapShare}fr) 8px minmax(0, ${100 - mapShare}fr)`
        } : undefined}
      >
        <MapPane>
          <PaneLabel text={paneLabels?.map} />
          <PaneControls label={t('SubjectViewer.GeoMapViewer.controlsLabel')}>
            <ZoomInButton disabled={atMaxZoom} onClick={() => handleZoom(1)} />
            <ZoomOutButton disabled={atMinZoom} onClick={() => handleZoom(-1)} />
            <RotateButton direction='left' onClick={() => handleRotate(-ROTATION_STEP_DEGREES)} />
            <RotateButton direction='right' onClick={() => handleRotate(ROTATION_STEP_DEGREES)} />
            {shownControls.measure && (
              <MeasureButton active={isMeasureModeActive} onClick={handleToggleMeasureMode} />
            )}
            <LayerControl
              layers={tileLayers}
              activeIndex={currentLayerIndex}
              onChange={setCurrentLayerIndex}
            />
            <OverlayLayerControl
              overlays={usableOverlayLayers}
              visibility={overlayVisibility}
              onToggle={handleOverlayToggle}
            />
            {geoJSON && (
              <>
                <RecenterButton onClick={handleRecenter} />
                {hasGeoDrawingTask && <ResetButton onClick={handleReset} />}
              </>
            )}
          </PaneControls>
          <MapContainer
            ref={containerRef}
            aria-label={t('SubjectViewer.GeoMapViewer.mapLabel')}
            role='region'
            className='map-container'
            tabIndex={0}
          />
          <TileLoadStatus
            failed={tileLoadStatus.failed}
            loading={tileLoadStatus.loading}
            onRetry={tileLoadStatus.retry}
          />
        </MapPane>
        {photoGeoJSON?.image && (
          <PaneDivider value={mapShare} onChange={setMapShare} onReset={resetMapShare} />
        )}
        {photoGeoJSON?.image && (
          <PhotoPane
            image={photoGeoJSON.image}
            label={paneLabels?.photo}
            rotation={(resolvedView.rotation ?? 0) + getTransformRotation(photoGeoJSON.transform)}
            tiePoints={tiePoints}
            onViewReady={setPhotoView}
          />
        )}
      </Panes>
      {(shownControls.units || shownControls.coordinateSearch) && (
        <Box direction='row' align='center' gap='small' margin={{ top: 'xsmall' }}>
          {shownControls.units && <UnitSelect value={selectedUnit} onChange={setSelectedUnit} />}
          {shownControls.coordinateSearch && <CoordinateInput onGoSubmit={handleCoordinateGo} />}
        </Box>
      )}
      {offersPreview && (
        <PhotoPreviewControl
          isShown={isPreviewShown}
          opacity={previewOpacity}
          pairCount={tiePoints.pairs.length}
          pairsNeeded={MINIMUM_FIT_PAIRS[transformMethod]}
          placedFrom={placement?.from}
          onOpacityChange={setPreviewOpacity}
          onToggle={setIsPreviewShown}
        />
      )}
    </StyledBox>
  )
}

GeoMapViewer.propTypes = {
  controls: shape({
    units: bool,
    defaultUnit: string,
    coordinateSearch: bool,
    measure: bool
  }),
  geoDrawingTask: shape({
    tools: arrayOf(shape({ type: string.isRequired, label: string, color: string })),
    type: string.isRequired
  }),
  geoJSON: shape({}),
  onFeaturesChange: func,
  onMapExtentChange: func,
  onMapReady: func,
  onSelectedFeatureChange: func,
  overlayLayers: arrayOf(shape({
    type: string.isRequired,
    label: string,
    url: string,
    typeName: string,
    attributions: string,
    style: shape({
      stroke: shape({ color: string, width: number }),
      fill: shape({ color: string })
    })
  })),
  paneLabels: shape({ map: string, photo: string }),
  photoGeoJSON: shape({
    image: shape({ url: string.isRequired, width: number, height: number }),
    transform: shape({ matrix: arrayOf(number), projection: string, type: string })
  }),
  projection: string,
  split: number,
  sunTimeTask: shape({
    place: shape({ date: string, latitude: number, longitude: number }),
    preview: bool,
    sun: shape({ azimuth: number, elevation: number })
  }),
  tileLayers: arrayOf(shape({
    type: string.isRequired,
    label: string,
    url: string,
    params: shape({}),
    attributions: string,
    format: string,
    projection: string,
    default: bool,
    hillshade: bool
  })),
  viewConfig: shape({
    bbox: arrayOf(number),
    maxZoom: number,
    minZoom: number,
    projection: string,
    rotation: number,
    zoom: number
  })
}

export default observer(GeoMapViewer)
