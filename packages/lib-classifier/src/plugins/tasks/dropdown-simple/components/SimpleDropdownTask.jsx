import { Markdownz } from '@zooniverse/react-components'
import { Box, Select, Text } from 'grommet'
import { Down } from 'grommet-icons'
import { observer } from 'mobx-react'
import { getSnapshot } from 'mobx-state-tree'
import PropTypes from 'prop-types'
import { useState } from 'react'
import styled from 'styled-components'
import { useTranslation } from '@translations/i18n'

const StyledText = styled(Text)`
  margin: 0;
  padding: 0;
  width: 100%;

  > *:first-child {
    margin-top: 0;
  }
`
const Label = styled.label`
    display: block;
    margin-bottom: 0.5em;
    font-size: .875rem;
  `

function SimpleDropdownTask({
  annotation,
  // Noting from https://github.com/zooniverse/front-end-monorepo/issues/7160#issuecomment-3951010034
  // autoFocus introduces accessibility and usability problems. It's set to false by default and
  // it's up to developers to enable it only when doing so would not cause accessibility problems.
  autoFocus = false,
  className = '',
  disabled = false,
  task,
}) {
  const { t } = useTranslation('plugins')
  const { value } = annotation
  const stringsSnapshot = getSnapshot(task.strings)
  const optionsPrefix = 'selects.0.options.*.'
  const [selectedOption, setSelectedOption] = useState('')

  // Process snapshot to get array of text options
  const optionsToDisplay = Object.entries(stringsSnapshot)
    .filter(([key, value]) => key.startsWith(optionsPrefix))
    .map(([key, value]) => value)
  const [filteredOptions, setFilteredOptions] = useState(optionsToDisplay)

  // If there is an annotation, we set that value as the selectedOption
  if (value?.option === true && selectedOption !== optionsToDisplay[value?.selection]) {
    setSelectedOption(optionsToDisplay[value?.selection])
  }

  // Responsible for input value and updating the annotation value
  // Grommet Select does now allow clearing the input value, so we know onChange handles a valid annotation value
  function onChange(ev) {
    let matchIndex = optionsToDisplay.indexOf(ev.value)
    setSelectedOption(ev.value)
    annotation.update({
      selection: matchIndex,
      option: true
    })
  }

  // Filter the full list of options when searching
  function onSearch(text) {
    const escapedText = text.replace(/[-\\^$*+?.()|[\]{}]/g, '\\$&');
    const exp = new RegExp(escapedText, 'i');
    setFilteredOptions(optionsToDisplay.filter((o) => exp.test(o)));
  }

  // Grommet selects the highlighted option on Enter or Space, but not on Tab, and the menu
  // stays open. On Tab, click the highlighted option so Grommet selects it and closes the menu,
  // then let focus move on to the next element.
  function onKeyDown(event) {
    if (event.key === 'Tab' && event.target.getAttribute('role') === 'option') {
      event.target.click()
    }
  }

  // onBlur() is called on focus (weird Grommet behavior)
  // Therefore, we clear our search value whenever we "focus" the input
  function onBlur() {
    onSearch('')
  }

  return (
    <Box
      className={className}
    >
      <StyledText
        as={Label}
        size='small'
        htmlFor={`${task.taskKey}-select`}
      >
        <Markdownz inline>
          {task.instruction}
        </Markdownz>
      </StyledText>
      <Box
        gap='xsmall'
      >
        <Select
          autoFocus={autoFocus}
          disabled={disabled}
          dropProps={{ trapFocus: false }}
          icon={<Down size='small' />}
          id={`${task.taskKey}-select`}
          labelKey='text'
          onChange={onChange}
          onKeyDown={onKeyDown}
          onSearch={onSearch}
          onBlur={onBlur}
          options={filteredOptions}
          placeholder={t('SimpleDropdownTask.selectPlaceholder')}
          size='small'
          value={selectedOption}
        />
      </Box>
    </Box>
  )
}

SimpleDropdownTask.propTypes = {
  annotation: PropTypes.shape({
    update: PropTypes.func,
    value: PropTypes.object
  }).isRequired,
  autoFocus: PropTypes.bool,
  className: PropTypes.string,
  disabled: PropTypes.bool,
  task: PropTypes.shape({
    allowCreate: PropTypes.bool,
    help: PropTypes.string,
    instruction: PropTypes.string,
    options: PropTypes.arrayOf(PropTypes.string),
    required: PropTypes.bool,
    strings: PropTypes.objectOf(PropTypes.string),
    taskKey: PropTypes.string,
  }).isRequired,
}

export default observer(SimpleDropdownTask)
