import { SpacedText } from '@zooniverse/react-components'
import { Box } from 'grommet'
import { string } from 'prop-types'
import styled from 'styled-components'

const LabelBox = styled(Box)`
  background-image: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.6));
  border-bottom-right-radius: 16px;
  left: 0;
  max-width: calc(100% - 80px); // Stays clear of the map buttons at the top right
  min-width: 40%;
  pointer-events: none;
  position: absolute;
  top: 0;
  z-index: 1;
`

function PanelLabel ({
  color = 'accent-1',
  label
}) {
  return (
    <LabelBox
      align='center'
      background={color}
      data-testid='geomap-panel-label'
      pad={{ horizontal: 'medium', vertical: 'xsmall' }}
    >
      <SpacedText color='black' size='small' truncate weight='bold'>
        {label}
      </SpacedText>
    </LabelBox>
  )
}

PanelLabel.propTypes = {
  color: string,
  label: string.isRequired
}

export default PanelLabel
