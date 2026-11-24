import asyncStates from '@zooniverse/async-states'
import { Box } from 'grommet'
import { observer } from 'mobx-react'
import { func } from 'prop-types'
import { useEffect, useState } from 'react'

import { useStores, useSubjectJSON } from '@hooks'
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
  const projection = classifierStore.workflows?.active?.configuration?.subject_viewer_config?.projection
  const viewConfig = classifierStore.workflows?.active?.configuration?.subject_viewer_config?.view

  const latest = subject?.stepHistory.latest

  return {
    activeStepTasks,
    latest,
    loadingState,
    overlayLayers,
    projection,
    subject,
    tileLayers,
    viewConfig
  }
}

// A subject's second JSON location describes the air photo shown beside the map.
export function getPhotoUrl(subject) {
  const jsonLocations = subject?.locations?.filter(location => location.type === 'application') ?? []
  return jsonLocations[1]?.url
}

function usePhotoGeoJSON(subject) {
  const url = getPhotoUrl(subject)
  const [photo, setPhoto] = useState(null)

  useEffect(() => {
    let current = true
    setPhoto(null)
    if (url) {
      fetch(url)
        .then(response => response.json())
        .then(data => current && setPhoto(data))
        .catch(error => console.error(error))
    }
    return () => { current = false }
  }, [url])

  return photo
}

const DEFAULT_HANDLER = () => true

function GeoMapViewerContainer ({
  onError = DEFAULT_HANDLER,
  onReady = DEFAULT_HANDLER
}) {
  const {
    activeStepTasks,
    latest,
    loadingState,
    overlayLayers,
    projection,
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
  const photoGeoJSON = usePhotoGeoJSON(subject)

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

  // Tell the time task which day it is at the subject, and where the subject is.
  const sunTimeTask = activeStepTasks.find(task => task?.type === 'sunTime')
  const subjectDate = geoJSONData?.lighting?.date
  const subjectBbox = geoJSONData?.bbox
  useEffect(() => {
    if (!sunTimeTask) return
    const [west, south, east, north] = subjectBbox ?? []
    sunTimeTask.setPlace(subjectDate && subjectBbox
      ? { date: subjectDate, latitude: (south + north) / 2, longitude: (west + east) / 2 }
      : null)
  }, [sunTimeTask, subjectDate, subjectBbox])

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
      <GeoMapViewer
        geoDrawingTask={geoDrawingTask}
        geoJSON={geoJSONData}
        overlayLayers={overlayLayers}
        photoGeoJSON={photoGeoJSON}
        projection={projection}
        subjectId={subject.id}
        sunTimeTask={sunTimeTask}
        tileLayers={tileLayers}
        viewConfig={viewConfig}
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
