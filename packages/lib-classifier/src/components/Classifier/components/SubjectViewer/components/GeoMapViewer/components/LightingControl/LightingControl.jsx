import { Box, RangeInput, Text } from 'grommet'
import { arrayOf, func, number, shape, string } from 'prop-types'

import { useTranslation } from '@translations/i18n'

const SLIDERS = [
  { key: 'azimuth', min: 0, max: 360, step: 1, unit: '°' },
  { key: 'elevation', min: 0, max: 90, step: 1, unit: '°' },
  { key: 'exaggeration', min: 1, max: 5, step: 0.5, unit: '×' }
]

const EMPTY_LOCKED = []
const round = value => Math.round(value * 10) / 10

function LightingControl ({ lighting, locked = EMPTY_LOCKED, onChange }) {
  const { t } = useTranslation('components')

  return (
    <Box direction='row' gap='medium' margin={{ top: 'xsmall' }} wrap>
      {SLIDERS.map(({ key, min, max, step, unit }) => {
        const label = t(`SubjectViewer.GeoMapViewer.LightingControl.${key}`)
        return (
          <Box key={key} width='small'>
            <Text size='small'>{`${label}: ${round(lighting[key])}${unit}`}</Text>
            <RangeInput
              a11yTitle={label}
              disabled={locked.includes(key)}
              min={min}
              max={max}
              step={step}
              value={lighting[key]}
              onChange={event => onChange({ [key]: Number(event.target.value) })}
            />
          </Box>
        )
      })}
    </Box>
  )
}

LightingControl.propTypes = {
  lighting: shape({
    azimuth: number,
    elevation: number,
    exaggeration: number
  }).isRequired,
  locked: arrayOf(string),
  onChange: func.isRequired
}

export default LightingControl
