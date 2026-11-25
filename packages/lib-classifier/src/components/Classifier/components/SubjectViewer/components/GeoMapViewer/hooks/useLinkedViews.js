import { useEffect } from 'react'
import { unByKey } from 'ol/Observable'

import { getTransformRotation } from '../components/PhotoPane/PhotoPane'
import { applyPhotoTransform, invertPhotoTransform } from '../helpers/photoTransform'

const VIEW_CHANGES = ['change:center', 'change:resolution', 'change:rotation']

// Keeps the map and the photo pane on the same ground: moving, zooming or turning one moves the other.
// The matrix places a photo pixel on the map. The photo pane opens on whatever the map shows.
export default function useLinkedViews({ map, photo, matrix }) {
  useEffect(() => {
    const toPhoto = matrix && invertPhotoTransform(matrix)
    if (!map || !photo || !toPhoto) return undefined
    const [a, b, , d, e] = matrix
    const metresPerPixel = Math.sqrt(Math.abs(a * e - b * d))
    const turn = (getTransformRotation({ matrix }) * Math.PI) / 180
    const [west, , , north] = photo.extent
    const mapView = map.getView()
    const photoView = photo.map.getView()
    let isFollowing = false

    function follow(leader, follower, place) {
      if (isFollowing || !leader.getCenter()) return
      isFollowing = true
      if (follower.getAnimating()) follower.cancelAnimations()
      place()
      isFollowing = false
    }
    // The pane counts up from the photo's bottom left corner; the matrix counts down from its top left.
    const photoFollows = () => follow(mapView, photoView, () => {
      const [x, y] = applyPhotoTransform(toPhoto, mapView.getCenter())
      photoView.setCenter([west + x, north - y])
      photoView.setResolution(mapView.getResolution() / metresPerPixel)
      photoView.setRotation(mapView.getRotation() + turn)
    })
    const mapFollows = () => follow(photoView, mapView, () => {
      const [x, y] = photoView.getCenter()
      mapView.setCenter(applyPhotoTransform(matrix, [x - west, north - y]))
      mapView.setResolution(photoView.getResolution() * metresPerPixel)
      mapView.setRotation(photoView.getRotation() - turn)
    })

    photoFollows()
    const keys = [
      ...VIEW_CHANGES.map(type => mapView.on(type, photoFollows)),
      ...VIEW_CHANGES.map(type => photoView.on(type, mapFollows))
    ]
    return () => keys.forEach(unByKey)
  }, [map, photo, matrix])
}
