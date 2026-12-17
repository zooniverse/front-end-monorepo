import { panoptes } from '@zooniverse/panoptes-js'
import useSWR from 'swr'

import usePanoptesAuthToken from '@hooks/usePanoptesAuthToken'

const SWROptions = {
  revalidateIfStale: true,
  revalidateOnMount: true,
  revalidateOnFocus: true,
  revalidateOnReconnect: true,
  refreshInterval: 0
}

async function fetchCollectionRoles({ collectionId, token }) {
  const authorization = token ? `Bearer ${token}` : undefined
  const collectionRoles = []

  async function getCollectionRoles(page = 1) {
    const response = await panoptes.get(
      '/collection_roles',
      { collection_id: collectionId, page },
      { authorization }
    )
    const { meta, collection_roles: roles = [] } = response?.body || {}
    collectionRoles.push(...roles)

    if (meta?.collection_roles?.next_page) {
      return getCollectionRoles(meta.collection_roles.next_page)
    }

    return collectionRoles
  }

  return getCollectionRoles()
}

export default function useCollectionRoles({ collectionId }) {
  const token = usePanoptesAuthToken()
  
  const key = token && collectionId ? { collectionId, token } : null
  return useSWR(key, fetchCollectionRoles, SWROptions)
}
