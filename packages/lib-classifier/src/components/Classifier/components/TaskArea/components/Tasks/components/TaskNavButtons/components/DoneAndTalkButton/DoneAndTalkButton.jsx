import { PrimaryButton } from '@zooniverse/react-components'
import { bool, func, string } from 'prop-types'
import { useTranslation } from '@translations/i18n'
import { ShareRounded } from 'grommet-icons'
import { Text } from 'grommet'
import styled from 'styled-components'

const StyledLabel = styled(Text)`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
`

const StyledButton = styled(PrimaryButton)`
  margin-right: 1ch;
  flex: 1 0;
  padding: 10px;
`

const Label = () => {
  const { t } = useTranslation('components')
  return (
    <StyledLabel>
      {t('TaskArea.Tasks.DoneAndTalkButton.doneAndTalk')}
      <ShareRounded
        size='0.825rem'
        color={{ light: 'black', dark: 'white' }}
        aria-label={t('TaskArea.Tasks.DoneAndTalkButton.newTab')}
      />
    </StyledLabel>
  )
}

const DEFAULT_HANDLER = () => true

function DoneAndTalkButton({
  disabled = false,
  onClick = DEFAULT_HANDLER,
  setSaving = DEFAULT_HANDLER,
  talkURL = ''
}) {
  function handleClick(event) {
    setSaving(true)
    const result = onClick(event)
    // Done & Talk is a button that submits the classification, so open Talk in a new tab from the click handler.
    window.open(talkURL, '_blank', 'noopener')
    return result
  }

  return (
    <StyledButton
      color='blue'
      label={<Label />}
      onClick={handleClick}
      disabled={disabled}
      onContextMenu={e => e.preventDefault()} // Done & Talk should not be opened via right click + open in a new tab. We do not want volunteers to see Talk for a subject while still classifying.
    />
  )
}

DoneAndTalkButton.propTypes = {
  disabled: bool,
  onClick: func,
  setSaving: func,
  talkURL: string
}

export default DoneAndTalkButton
