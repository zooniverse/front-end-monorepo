import { Markdownz } from '@zooniverse/react-components'
import { Box, RangeInput, Text } from 'grommet'
import { observer } from 'mobx-react'
import { bool, func, number, shape, string } from 'prop-types'
import { useEffect } from 'react'
import styled from 'styled-components'

import { useTranslation } from '@translations/i18n'
import { formatDate, formatMinutes, MINUTES_PER_DAY } from '../helpers/clock'

const STEP_MINUTES = 5

const StyledText = styled(Text)`
  margin: 0;
  padding: 0;
  width: 100%;

  > *:first-child {
    margin-top: 0;
  }
`

function SunTimeTask({
  annotation,
  disabled = false,
  task
}) {
  const { t, i18n } = useTranslation('plugins')
  const locale = i18n?.language
  const { clock, minutes, place } = task
  const isUnanswered = !annotation.value

  // The time the slider opens at is already an answer.
  useEffect(() => {
    if (place && isUnanswered) annotation.setDefault(task.answerAt(task.minutes))
  }, [annotation, isUnanswered, place, task])

  if (!place) {
    return (
      <Box>
        <StyledText as='legend' size='small'>
          <Markdownz>{task.instruction}</Markdownz>
        </StyledText>
        <Text size='small'>{t('SunTimeTask.noDate')}</Text>
      </Box>
    )
  }

  const reading = formatMinutes(minutes, locale)
  const clockName = t(`SunTimeTask.clocks.${clock}`, { defaultValue: clock })

  return (
    <Box gap='xsmall'>
      <StyledText as='legend' size='small'>
        <Markdownz>{task.instruction}</Markdownz>
      </StyledText>
      <Text size='small'>{formatDate(place.date, locale)}</Text>
      <Text size='large' weight='bold'>{reading}</Text>
      <RangeInput
        a11yTitle={t('SunTimeTask.timeOfDay')}
        aria-valuetext={reading}
        disabled={disabled}
        min={0}
        max={MINUTES_PER_DAY}
        step={STEP_MINUTES}
        value={minutes}
        onChange={function handleChange(event) {
          annotation.update(task.answerAt(Number(event.target.value)))
        }}
      />
      <Box direction='row' justify='between'>
        <Text size='xsmall'>{formatMinutes(0, locale)}</Text>
        <Text size='xsmall'>{formatMinutes(MINUTES_PER_DAY, locale)}</Text>
      </Box>
      <Text size='small'>{t('SunTimeTask.clock', { clock: clockName })}</Text>
    </Box>
  )
}

SunTimeTask.propTypes = {
  annotation: shape({
    setDefault: func,
    update: func
  }).isRequired,
  disabled: bool,
  task: shape({
    answerAt: func,
    clock: string,
    instruction: string,
    minutes: number,
    place: shape({
      date: string,
      latitude: number,
      longitude: number
    })
  }).isRequired
}

export default observer(SunTimeTask)
