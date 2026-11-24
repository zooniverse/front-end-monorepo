import { defaults as defaultInteractions } from 'ol/interaction/defaults'

// The pane's tabindex would otherwise make OL gate drag-pan and wheel-zoom behind focus.
export default function createPaneInteractions() {
  return defaultInteractions({ onFocusOnly: false })
}
