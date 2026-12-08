import { createRoot } from 'react-dom/client'
import Overlay from 'ol/Overlay'

import DeleteIcon from '@plugins/drawingTools/components/DeleteButton/DeleteIcon'

const ICON_RADIUS = 8
const ICON_BOX = (ICON_RADIUS + 2) * 2

// A delete button that rides beside a selected feature on a pane.
export default function createDeleteOverlay({ map, ariaLabel, onDelete, onHoverChange = undefined }) {
  const element = document.createElement('div')
  element.style.display = 'none'
  const root = createRoot(element)

  root.render(
    <button
      aria-label={ariaLabel}
      onClick={(event) => { event.preventDefault(); event.stopPropagation(); onDelete() }}
      onPointerEnter={() => onHoverChange?.(true)}
      onPointerLeave={() => onHoverChange?.(false)}
      style={{ background: 'transparent', border: 0, padding: 0, cursor: 'pointer', lineHeight: 0 }}
      title={ariaLabel}
      type='button'
    >
      <svg height={ICON_BOX} viewBox={`-${ICON_BOX / 2} -${ICON_BOX / 2} ${ICON_BOX} ${ICON_BOX}`} width={ICON_BOX}>
        <DeleteIcon radius={ICON_RADIUS} />
      </svg>
    </button>
  )

  const overlay = new Overlay({ element, positioning: 'center-center', offset: [-16, -16], stopEvent: true })
  map.addOverlay(overlay)

  return {
    show(coordinate) {
      overlay.setPosition(coordinate)
      element.style.display = ''
    },
    hide() {
      overlay.setPosition(undefined)
      element.style.display = 'none'
    },
    destroy() {
      map.removeOverlay(overlay)
      root.unmount()
    }
  }
}
