export default function getCollectionRouteSlug(collection) {
  const collectionName = collection.slug.split('/').at(-1)
  return collectionName ? collection.slug : `${collection.slug}${collection.id}`
}
