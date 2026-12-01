/*
useProjectPreferences() is a hook for _fetching_ Panoptes project preferences data belonging associated with a specific user. This data is modified to also contain partial project data (notably, the project name). Due to the possibly large number of items, this hook uses a _paging_ system.

Input:
- An Object containing: `userId`, `page` (default=1), `pageSize` (default=20)

Output:
- Standard useSWR() output.
- `swrOutput.data` contains:
  - `projectPreferences`: array of Project Preferences. These are not "pure" Project Preferences resources, but modified to also include some Project data.
  - itemCount: total number of Project Preferences associated with the user ID.
  - pageCount: total number of pages containing Project Preferences. (It's basically Math.ceil(itemCount / pageSize).)
 */

import { panoptes } from '@zooniverse/panoptes-js'
import { usePanoptesAuthToken } from '@zooniverse/react-components/hooks'
import useSWR from 'swr'

// Use default SWR settings, except for...
const SWROptions = {
   // Don't revalidate when window (re-)gains focus, because it will reset any
   // unsaved changes whenever the user checks a different tab/window.
  revalidateOnFocus: false,
}

async function fetchProjectPreferences ({ userId, token, page, pageSize }) {
  const authorization = `Bearer ${token}`
  const query = { 'user_ud': userId }

  try {
    const { body } = await panoptes.get('/project_preferences', query, { authorization })
    const projectPreferences = body.project_preferences
    const { count, pageCount } = body.meta.project_preferences

    return {
      projectPreferences,
      itemCount: count,
      pageCount,
    }
  } catch (error) {
    console.error(error)
    throw error
  }
}

export default function useProjectPreferences ({ userId, page = 1, pageSize = 20 }) {
  // Use user ID and authentication token as SWR key.
  // ⚠️ WARNING: Panoptes Auth Token can change if user is logged in long
  // enough to trigger an automatic refresh. This MAY lead to shenanigans.
  const token = usePanoptesAuthToken()
  const key = (token && userId)
    ? {
      userId,
      token,
      page,
      pageSize,
      resource: '/project_preferences',    
    }
    : null

  return useSWR(key, fetchProjectPreferences, SWROptions)
}
