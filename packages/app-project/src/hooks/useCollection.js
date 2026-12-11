import { collections } from '@zooniverse/panoptes-js'
import useSWR from 'swr'

import usePanoptesAuthToken from '@hooks/usePanoptesAuthToken'

const SWROptions = {
  revalidateIfStale: true,
  revalidateOnMount: true,
  revalidateOnFocus: true,
  revalidateOnReconnect: true,
  refreshInterval: 0
}

async function fetchCollection({ slug, token }) {
  const authorization = token ? `Bearer ${token}` : undefined
  
  const response = await collections.get({ authorization, query: { slug } })
  const collection = response?.body?.collections?.[0]
  if (collection) return collection

  // If the slug lookup fails and the slug ends with a collection ID, then retry by ID.
  // This can occur if panoptes has trouble converting the collection display_name to a URL-friendly format for the slug.
  // In such cases, the URL may contain the collection ID at the end instead of the collection name.
  const collectionId = slug.match(/\/(\d+)$/)?.[1]

  if (!collectionId) return collection

  const idResponse = await collections.get({ authorization, id: collectionId })
  return idResponse?.body?.collections?.[0]
}

export default function useCollection({ slug }) {
  const token = usePanoptesAuthToken()
  
  const key = slug ? { slug, token } : null
  
  return useSWR(key, fetchCollection, SWROptions)
}
