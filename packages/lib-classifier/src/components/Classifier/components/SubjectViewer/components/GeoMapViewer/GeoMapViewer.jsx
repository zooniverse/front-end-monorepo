import { Box } from 'grommet'
import { observer } from 'mobx-react'
import { arrayOf, bool, func, number, object, oneOfType, shape, string } from 'prop-types'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import styled from 'styled-components'
import GeoJSON from 'ol/format/GeoJSON'
import throttle from 'lodash/throttle'
import { unByKey } from 'ol/Observable'
import { transform } from 'ol/proj'

import { useTranslation } from '@translations/i18n'
import CoordinateInput from './components/CoordinateInput'
import LayerControl from './components/LayerControl'
import MeasureButton from './components/MeasureButton'
import OverlayLayerControl from './components/OverlayLayerControl'
import PanelLabel from './components/PanelLabel'
import RecenterButton from './components/RecenterButton'
import ResetButton from './components/ResetButton'
import TileLoadStatus from './components/TileLoadStatus'
import UnitSelect from './components/UnitSelect'
import ZoomInButton from './components/ZoomInButton'
import ZoomOutButton from './components/ZoomOutButton'
import { geoJSONOptions, ZOOM_ANIMATION_DURATION_MS } from './helpers/constants'
import { DEFAULT_LIGHTING } from './helpers/createTileLayer'
import getViewportBbox from './helpers/getViewportBbox'
import loadGeoJSON from './helpers/loadGeoJSON'
import { clearSelectedFeature, fitViewToExtent } from './helpers/mapSelection'
import resolveViewConfig, { CODE_VIEW_DEFAULTS, subjectViewTier } from './helpers/resolveViewConfig'

import useMapCursor from './hooks/useMapCursor'
import useMapInteractions from './hooks/useMapInteractions'
import useMapSelection from './hooks/useMapSelection'
import useOLMap, { isUsableOverlayDescriptor } from './hooks/useOLMap'
import useSelectionLayer from './hooks/useSelectionLayer'
import useTileLoadStatus from './hooks/useTileLoadStatus'
import useZoomLimits from './hooks/useZoomLimits'

const StyledBox = styled(Box)`
  isolation: isolate; // Keeps the map controls below dialogs that open in the task area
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

const ControlsBox = styled(Box)`
  gap: 15px;
  position: absolute;
  top: 23px;
  right: 20px;
  z-index: 1;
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

function GeoMapViewer({
  controls = undefined,
  geoDrawingTask,
  geoJSON = undefined,
  label = undefined,
  lighting = undefined,
  onFeaturesChange = undefined,
  onMapExtentChange = undefined,
  onMapReady = undefined,
  onSelectedFeatureChange = undefined,
  overlayLayers = EMPTY_OVERLAY_LAYERS,
  panelColor = undefined,
  panelLabel = undefined,
  tileLayers = EMPTY_TILE_LAYERS,
  viewConfig = undefined
}) {
  const [isMeasureModeActive, setIsMeasureModeActive] = useState(false)
  const [selectedUnit, setSelectedUnit] = useState('meters')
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

  // Each control shows unless it is turned off.
  const showUnits = controls?.units !== false
  const showCoordinateSearch = controls?.coordinateSearch !== false
  const showMeasure = controls?.measure !== false
  const showScale = controls?.scale !== false

  // View settings inherit: default < workflow < subject.
  const resolvedView = useMemo(() => (
    resolveViewConfig(CODE_VIEW_DEFAULTS, viewConfig, subjectViewTier(geoJSON))
  ), [viewConfig, geoJSON])

  const { map, source, layer, scaleLine, overlays, baseLayer } = useOLMap(containerRef, tileLayers, overlayLayers, currentLayerIndex, resolvedView.projection)
  const { atMaxZoom, atMinZoom } = useZoomLimits(map)

  useEffect(() => {
    if (map && scaleLine && !showScale) map.removeControl(scaleLine)
  }, [map, scaleLine, showScale])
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

  useMapCursor({
    map,
    layer,
    select,
    draw,
    modify,
    moveToClick,
    pointDraw,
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

  const drawnLighting = useMemo(() => ({ ...DEFAULT_LIGHTING, ...lighting }), [lighting])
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
    if (!map || !geoDrawingTask?.updateMapContext) return undefined
    function reportViewportBbox() {
      geoDrawingTask.updateMapContext({ viewportBbox: getViewportBbox(map) })
    }
    geoDrawingTask.updateMapContext({ viewProjection: map.getView().getProjection().getCode() })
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
        features: collection.features?.map((feature) => ({
          ...feature,
          properties: sanitizeProperties(feature.properties || {})
        })) || []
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
    fitViewToExtent(map, extent, ZOOM_ANIMATION_DURATION_MS, resolvedView.zoom)
  }, [map, source, resolvedView])

  const handleReset = useCallback(() => {
    if (!map || !source || !geoJSON) return
    setIsMeasureModeActive(false)
    loadGeoJSON({ map, source, select, measure, data: geoJSON, autoSelect, viewConfig: resolvedView })
  }, [map, source, select, measure, geoJSON, autoSelect, resolvedView])

  const handleZoom = useCallback((delta) => {
    if (!map) return
    const view = map.getView()
    const target = view.getConstrainedZoom((view.getZoom() ?? 0) + delta)
    view.cancelAnimations()
    view.animate({ zoom: target, duration: ZOOM_ANIMATION_DURATION_MS })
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
      {panelLabel && <PanelLabel color={panelColor} label={panelLabel} />}
      <ControlsBox align='end'>
        <ZoomInButton disabled={atMaxZoom} onClick={() => handleZoom(1)} />
        <ZoomOutButton disabled={atMinZoom} onClick={() => handleZoom(-1)} />
        {showMeasure && <MeasureButton active={isMeasureModeActive} onClick={handleToggleMeasureMode} />}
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
      </ControlsBox>
      <MapContainer
        ref={containerRef}
        aria-label={label ?? t('SubjectViewer.GeoMapViewer.mapLabel')}
        role='region'
        className='map-container'
        tabIndex={0}
      />
      <TileLoadStatus
        failed={tileLoadStatus.failed}
        loading={tileLoadStatus.loading}
        onRetry={tileLoadStatus.retry}
      />
      {(showUnits || showCoordinateSearch) && (
        <Box direction='row' align='center' gap='small' margin={{ top: 'xsmall' }}>
          {showUnits && <UnitSelect value={selectedUnit} onChange={setSelectedUnit} />}
          {showCoordinateSearch && <CoordinateInput onGoSubmit={handleCoordinateGo} />}
        </Box>
      )}
    </StyledBox>
  )
}

GeoMapViewer.propTypes = {
  controls: shape({ coordinateSearch: bool, measure: bool, scale: bool, units: bool }),
  geoDrawingTask: shape({
    tools: arrayOf(shape({ type: string.isRequired, label: string, color: string })),
    type: string.isRequired
  }),
  geoJSON: shape({}),
  label: string,
  lighting: shape({ azimuth: number, elevation: number, exaggeration: number }),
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
  panelColor: string,
  panelLabel: string,
  tileLayers: arrayOf(shape({
    type: string.isRequired,
    label: string,
    url: string,
    params: shape({}),
    attributions: string,
    format: string,
    projection: string,
    hillshade: bool,
    default: bool
  })),
  viewConfig: shape({
    bbox: arrayOf(number),
    maxZoom: number,
    minZoom: number,
    projection: oneOfType([string, object]),
    rotation: number,
    zoom: number
  })
}

export default observer(GeoMapViewer)
