import { ZOOM_ANIMATION_DURATION_MS } from './constants'

export function zoomView(view, delta) {
  const target = view.getConstrainedZoom((view.getZoom() ?? 0) + delta)
  view.cancelAnimations()
  view.animate({ zoom: target, duration: ZOOM_ANIMATION_DURATION_MS })
}

// Works in whole degrees so repeated steps add up exactly and return to zero.
export function rotateView(view, degrees) {
  const current = Math.round((view.getRotation() * 180) / Math.PI)
  view.setRotation(((current + degrees) * Math.PI) / 180)
}
