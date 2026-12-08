import { Stroke, Style } from 'ol/style'

import asMSTFeature from './asMSTFeature'
import { SUBJECT_OUTLINE_COLOR, SUBJECT_OUTLINE_WIDTH } from './constants'
import { getTiePointStyle, isTiePointFeature } from './tiePoints'

// Subjects can carry geometries no drawing tool makes, such as the survey-area
// polygon a mapping subject is scoped to. Outline them so volunteers can see the
// area they are working in; no fill, so the imagery stays readable.
const subjectStyle = new Style({
  stroke: new Stroke({ color: SUBJECT_OUTLINE_COLOR, width: SUBJECT_OUTLINE_WIDTH })
})

export default function getFeatureStyle({ feature, geoDrawingTask, isSelected = false, resolution }) {
  if (isTiePointFeature(feature)) {
    return [getTiePointStyle({ pair: feature.get('pair'), isSelected })]
  }
  const mstFeature = asMSTFeature(feature)
  if (!mstFeature) {
    return feature?.getGeometry?.() ? subjectStyle : null
  }
  // A mark model with no tool for this feature (a subject's own polygon) falls back to the subject outline.
  return mstFeature.getStyles({ feature, geoDrawingTask, isSelected, resolution }) ?? subjectStyle
}
