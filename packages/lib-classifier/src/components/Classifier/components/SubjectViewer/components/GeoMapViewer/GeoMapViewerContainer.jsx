import asyncStates from '@zooniverse/async-states'
import { Box } from 'grommet'
import { observer } from 'mobx-react'
import Projection from 'ol/proj/Projection'
import { func, number, shape, string } from 'prop-types'
import { useEffect, useMemo } from 'react'
import styled from 'styled-components'

import { useStores, useSubjectJSON } from '@hooks'
import { useTranslation } from '@translations/i18n'
import GeoMapViewer from './GeoMapViewer'
import ReferenceData from './components/ReferenceData'

const EMPTY_TILE_LAYERS = []
const EMPTY_OVERLAY_LAYERS = []

export function storeMapper(classifierStore) {
  const {
    subjects: {
      active: subject
    },
    subjectViewer: {
      loadingState
    },
    workflowSteps: {
      activeStepTasks
    }
  } = classifierStore

  const configuredTileLayers = classifierStore.workflows?.active?.configuration?.subject_viewer_config?.tile_layers
  const tileLayers = Array.isArray(configuredTileLayers) ? configuredTileLayers : EMPTY_TILE_LAYERS
  const configuredOverlayLayers = classifierStore.workflows?.active?.configuration?.subject_viewer_config?.overlay_layers
  const overlayLayers = Array.isArray(configuredOverlayLayers) ? configuredOverlayLayers : EMPTY_OVERLAY_LAYERS
  const controls = classifierStore.workflows?.active?.configuration?.subject_viewer_config?.controls
  const viewConfig = classifierStore.workflows?.active?.configuration?.subject_viewer_config?.view
  const panelLabels = classifierStore.workflows?.active?.configuration?.subject_viewer_config?.panel_labels

  const latest = subject?.stepHistory.latest

  return {
    activeStepTasks,
    controls,
    latest,
    loadingState,
    overlayLayers,
    panelLabels,
    subject,
    tileLayers,
    viewConfig
  }
}

const DEFAULT_HANDLER = () => true

const IMAGE_CONTROLS = { coordinateSearch: false, measure: false, scale: false, units: false }

export function imageViewerProps (image) {
  const { url, width, height } = image ?? {}
  if (!url || !width || !height) return null
  return {
    tileLayers: [{ type: 'cog', url }],
    viewConfig: { projection: new Projection({ code: 'image-pixels', units: 'pixels', extent: [0, 0, width, height] }) }
  }
}

const Panes = styled.div`
  display: grid;
  grid-auto-columns: minmax(0, 1fr);
  grid-auto-flow: column;
  height: 100%;
`

function panelName (name, fallback) {
  return (typeof name === 'string' && name.trim()) || fallback
}

export function GeoMapPanes ({ geoJSON = undefined, panelLabels = undefined, ...mapProps }) {
  const { t } = useTranslation('components')
  const image = useMemo(() => imageViewerProps(geoJSON?.georeference_image), [geoJSON])
  const mapLabel = panelName(panelLabels?.map, t('SubjectViewer.GeoMapViewer.mapPanelLabel'))
  const imageLabel = panelName(panelLabels?.image, t('SubjectViewer.GeoMapViewer.imageLabel'))

  return (
    <Panes>
      <GeoMapViewer
        geoJSON={geoJSON}
        panelColor='accent-2'
        panelLabel={image ? mapLabel : undefined}
        {...mapProps}
      />
      {image && (
        <GeoMapViewer
          controls={IMAGE_CONTROLS}
          label={imageLabel}
          panelColor='accent-1'
          panelLabel={imageLabel}
          {...image}
        />
      )}
    </Panes>
  )
}

GeoMapPanes.propTypes = {
  geoJSON: shape({
    georeference_image: shape({ url: string, width: number, height: number })
  }),
  panelLabels: shape({ image: string, map: string })
}

function GeoMapViewerContainer ({
  onError = DEFAULT_HANDLER,
  onReady = DEFAULT_HANDLER
}) {
  const {
    activeStepTasks,
    controls,
    latest,
    loadingState,
    overlayLayers,
    panelLabels,
    subject,
    tileLayers,
    viewConfig
  } = useStores(storeMapper)
  const {
    data,
    error,
    loading,
    type,
    viewer
  } = useSubjectJSON({
    onError,
    onReady,
    subject
  })

  let geoJSONData = null
  let referenceData = null
  
  if (data && type?.name === 'GeoJSON') {
    geoJSONData = data
    referenceData = data.reference_data
  }

  // Initialize the geoDrawing annotation with GeoJSON data
  useEffect(() => {
    const geoAnnotation = latest?.annotations?.find(annotation => annotation?.taskType === 'geoDrawing')
    if (geoAnnotation && geoJSONData && !geoAnnotation.value) {
      geoAnnotation.update(geoJSONData)
    }
  }, [geoJSONData, latest?.annotations])

  function handleFeaturesChange(updatedFeatureCollection) {
    const geoAnnotation = latest?.annotations?.find(annotation => annotation?.taskType === 'geoDrawing')
    if (geoAnnotation && updatedFeatureCollection) {
      geoAnnotation.update(updatedFeatureCollection)
    }
  }

  function handleSelectedFeatureChange(featureInfo) {
    const geoDrawingTask = activeStepTasks.find(task => task?.type === 'geoDrawing')
    if (!geoDrawingTask) return

    if (featureInfo) {
      geoDrawingTask.setActiveFeature?.(featureInfo.mstFeature)
      geoDrawingTask.setActiveOlFeature?.(featureInfo.olFeature)
    } else {
      geoDrawingTask.clearActiveFeature?.()
      geoDrawingTask.clearActiveOlFeature?.()
    }
  }

  function handleMapExtentChange(extentInfo) {
    const geoDrawingTask = activeStepTasks.find(task => task?.type === 'geoDrawing')
    if (geoDrawingTask) {
      geoDrawingTask.setMapExtent?.(extentInfo)
    }
  }

  if (loadingState === asyncStates.loading || loading) {
    return null
  }
  if (error) {
    return <p>{ error.message }</p>
  }

  const geoDrawingTask = activeStepTasks.find(task => task.type === 'geoDrawing')

  return (
    <Box fill>
      {referenceData && <ReferenceData data={referenceData} />}
      <GeoMapPanes
        controls={controls}
        geoDrawingTask={geoDrawingTask}
        geoJSON={geoJSONData}
        overlayLayers={overlayLayers}
        panelLabels={panelLabels}
        viewConfig={viewConfig}
        subjectId={subject.id}
        tileLayers={tileLayers}
        onFeaturesChange={handleFeaturesChange}
        onMapExtentChange={handleMapExtentChange}
        onSelectedFeatureChange={handleSelectedFeatureChange}
      />
    </Box>
  )
}

GeoMapViewerContainer.propTypes = {
  onError: func,
  onReady: func
}

export default observer(GeoMapViewerContainer)
