import { Box } from 'grommet'
import { node, string } from 'prop-types'
import styled from 'styled-components'

const ControlsBox = styled(Box)`
  gap: 15px;
  position: absolute;
  top: 23px;
  right: 20px;
  z-index: 1;
  // The box is as wide as its widest control. Clicks in its gaps go to the pane beneath.
  pointer-events: none;

  > * {
    pointer-events: auto;
  }
`

function PaneControls({ children, label }) {
  return (
    <ControlsBox a11yTitle={label} align='end' role='group'>
      {children}
    </ControlsBox>
  )
}

PaneControls.propTypes = {
  children: node,
  label: string.isRequired
}

export default PaneControls
