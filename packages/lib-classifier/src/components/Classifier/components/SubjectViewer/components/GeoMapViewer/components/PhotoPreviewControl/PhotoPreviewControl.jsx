import { Box, CheckBox, RangeInput, Text } from 'grommet'
import { bool, func, number, oneOf } from 'prop-types'

import { useTranslation } from '@translations/i18n'
import { MINIMUM_FIT_PAIRS } from '../../helpers/photoTransform'

function PhotoPreviewControl ({
  isShown = false,
  opacity,
  pairCount = 0,
  pairsNeeded = MINIMUM_FIT_PAIRS.similarity,
  placedFrom = null,
  onOpacityChange,
  onToggle
}) {
  const { t } = useTranslation('components')
  const prefix = 'SubjectViewer.GeoMapViewer.PhotoPreviewControl'
  const opacityLabel = t(`${prefix}.opacity`)
  const percent = Math.round(opacity * 100)
  const placedText = {
    pairs: t(`${prefix}.fromPairs`, { count: pairCount }),
    subject: t(`${prefix}.fromSubject`)
  }[placedFrom] ?? t(`${prefix}.needsPairs`, { count: pairsNeeded })

  return (
    <Box data-preview-control direction='row' align='center' gap='medium' margin={{ top: 'xsmall' }} wrap>
      <CheckBox
        checked={isShown}
        disabled={!placedFrom}
        label={t(`${prefix}.preview`)}
        name='photo-preview'
        onChange={event => onToggle(event.target.checked)}
      />
      <Text size='small'>{placedText}</Text>
      <Box width='small'>
        <Text size='small'>{`${opacityLabel}: ${percent}%`}</Text>
        <RangeInput
          a11yTitle={opacityLabel}
          disabled={!isShown}
          min={0}
          max={100}
          step={5}
          value={percent}
          onChange={event => onOpacityChange(Number(event.target.value) / 100)}
        />
      </Box>
    </Box>
  )
}

PhotoPreviewControl.propTypes = {
  isShown: bool,
  opacity: number.isRequired,
  pairCount: number,
  pairsNeeded: number,
  placedFrom: oneOf(['pairs', 'subject']),
  onOpacityChange: func.isRequired,
  onToggle: func.isRequired
}

export default PhotoPreviewControl
