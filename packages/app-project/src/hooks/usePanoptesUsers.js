import { useEffect, useState } from 'react'
import useSWR from 'swr'

import fetchUsers from '@helpers/fetchUsers'

const SWROptions = {
  revalidateIfStale: true,
  revalidateOnMount: true,
  revalidateOnFocus: true,
  revalidateOnReconnect: true,
  refreshInterval: 0
}

export default function usePanoptesUsers(query) {
  const search = query?.search?.trim()
  const [debouncedSearch, setDebouncedSearch] = useState('')

  useEffect(function debounceUserSearch() {
    if (!search) {
      setDebouncedSearch('')
      return undefined
    }

    const timeout = setTimeout(() => setDebouncedSearch(search), 200)
    return () => clearTimeout(timeout)
  }, [search])

  const key = query?.id
    ? query
    : search && debouncedSearch
      ? { ...query, search: debouncedSearch, page_size: 10 }
      : null

  return useSWR(
    key,
    request => fetchUsers(request, { pageLimit: request.search ? 1 : null }),
    SWROptions
  )
}
