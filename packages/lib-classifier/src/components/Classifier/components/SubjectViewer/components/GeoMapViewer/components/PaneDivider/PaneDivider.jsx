import { func, number } from 'prop-types'
import { useRef } from 'react'
import styled from 'styled-components'

import { useTranslation } from '@translations/i18n'

export const MIN_SPLIT = 25
export const MAX_SPLIT = 75
const KEY_STEP = 5

export function clampSplit(value) {
  return Math.min(MAX_SPLIT, Math.max(MIN_SPLIT, Math.round(value)))
}

const Grip = styled.div`
  cursor: col-resize;
  position: relative;
  touch-action: none;

  &::after {
    background: rgba(128, 128, 128, 0.5);
    border-radius: 2px;
    bottom: 30%;
    content: '';
    left: 2px;
    position: absolute;
    right: 2px;
    top: 30%;
    transition: background 0.15s;
  }

  &:hover::after,
  &:focus-visible::after,
  &[data-dragging='true']::after {
    background: rgba(128, 128, 128, 0.95);
  }

  &:focus-visible {
    outline: 2px solid #addde0;
  }
`

// The bar between the map and the photo: drag it, or use the arrow keys, to give one pane more width.
function PaneDivider({ onChange, onReset, value }) {
  const { t } = useTranslation('components')
  const dragging = useRef(false)

  function splitAt(element, clientX) {
    const { left, width } = element.parentElement.getBoundingClientRect()
    if (!width) return value
    return clampSplit(((clientX - left) / width) * 100)
  }

  function handlePointerDown(event) {
    dragging.current = true
    event.currentTarget.dataset.dragging = 'true'
    event.currentTarget.setPointerCapture?.(event.pointerId)
  }

  function handlePointerMove(event) {
    if (dragging.current) onChange(splitAt(event.currentTarget, event.clientX))
  }

  function handlePointerUp(event) {
    dragging.current = false
    event.currentTarget.dataset.dragging = 'false'
    event.currentTarget.releasePointerCapture?.(event.pointerId)
  }

  function handleKeyDown(event) {
    const step = { ArrowLeft: -KEY_STEP, ArrowRight: KEY_STEP }[event.key]
    if (!step) return
    event.preventDefault()
    onChange(clampSplit(value + step))
  }

  return (
    <Grip
      aria-label={t('SubjectViewer.GeoMapViewer.PaneDivider.label')}
      aria-orientation='vertical'
      aria-valuemax={MAX_SPLIT}
      aria-valuemin={MIN_SPLIT}
      aria-valuenow={value}
      onDoubleClick={onReset}
      onKeyDown={handleKeyDown}
      onPointerCancel={handlePointerUp}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      role='separator'
      tabIndex={0}
    />
  )
}

PaneDivider.propTypes = {
  onChange: func.isRequired,
  onReset: func.isRequired,
  value: number.isRequired
}

export default PaneDivider
