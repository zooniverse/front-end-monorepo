import { isPathTool } from './pathFeatures'

function getInteractionStates({ activeToolType, isMeasureModeActive, canCreatePoints = false }) {
  const isDrawing = isPathTool(activeToolType) && !isMeasureModeActive
  const placesPoints = activeToolType === 'Point' || activeToolType === 'TiePoint'
  const isPointDrawing = placesPoints && canCreatePoints && !isMeasureModeActive

  return {
    measure: isMeasureModeActive,
    lineStringDraw: isDrawing,
    lineStringModify: isDrawing,
    pointDraw: isPointDrawing,
    select: !isMeasureModeActive,
    translate: !isMeasureModeActive && !isDrawing,
    modifyUncertainty: !isMeasureModeActive && !isDrawing,
    moveToClick: !isMeasureModeActive && !isDrawing
  }
}

export default getInteractionStates
