import { collections } from '@zooniverse/panoptes-js'
import { useSWRConfig } from 'swr'

import useCollection from '@hooks/useCollection'
import usePanoptesAuthToken from '@hooks/usePanoptesAuthToken'

/**
 * Updates and deletes a collection and manages the related SWR caches.
 */
export default function useCollectionMutations({ collectionId, slug }) {
  const token = usePanoptesAuthToken()
  const { mutate: mutateCollection } = useCollection({ slug })
  const { mutate } = useSWRConfig()

  async function updateCollection(data) {
    if (!token || !collectionId) throw new Error('Collection authorization or ID is missing')
    return mutateCollection(async () => {
      const response = await collections.update({
        authorization: `Bearer ${token}`,
        data,
        id: collectionId
      })
      const updated = response?.body?.collections?.[0]
      if (!updated?.id || !updated?.slug) throw new Error('Invalid collection update response')
      return updated
    }, { revalidate: false })
  }

  async function deleteCollection() {
    if (!token || !collectionId) throw new Error('Collection authorization or ID is missing')
    await collections.delete({ authorization: `Bearer ${token}`, id: collectionId })
  }

  async function cacheUpdatedCollection(collection) {
    await mutate({ slug: collection.slug, token }, collection, { revalidate: false })
  }

  async function clearDeletedCollection() {
    await mutateCollection(undefined, { revalidate: false })
    await mutate(key => key?.collectionId === collectionId, undefined, { revalidate: false })
  }

  return {
    cacheUpdatedCollection,
    clearDeletedCollection,
    deleteCollection,
    updateCollection
  }
}
