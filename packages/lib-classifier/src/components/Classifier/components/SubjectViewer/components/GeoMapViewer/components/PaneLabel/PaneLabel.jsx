import { string } from 'prop-types'
import styled from 'styled-components'

const Label = styled.div`
  background: rgba(0, 0, 0, 0.65);
  border-radius: 4px;
  color: white;
  font-size: 0.875rem;
  left: 8px;
  max-width: calc(100% - 72px);
  overflow: hidden;
  padding: 2px 8px;
  pointer-events: none;
  position: absolute;
  text-overflow: ellipsis;
  top: 8px;
  white-space: nowrap;
  z-index: 1;
`

function PaneLabel({ text = '' }) {
  const shown = text?.trim()
  if (!shown) return null
  return <Label data-testid='pane-label'>{shown}</Label>
}

PaneLabel.propTypes = {
  text: string
}

export default PaneLabel
