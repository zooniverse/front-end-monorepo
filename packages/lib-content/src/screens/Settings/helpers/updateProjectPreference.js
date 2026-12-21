/*
updateProjectPreference() is a function for _saving_ Project Preference
resource changes to Panoptes.

Input:
1. (object): an object with key-value pairs that we want to change.
2. (string): Project Preference resource's ID.

Output:
- Updated Project Preference resource, on success.

Potentially throws:
- API errors from Panoptes.

Notes:
- Performs a GET to Panoptes (to get some validation data for the header),
  then a PUT with the new data.
- Protip: this should be used with an optimistic UI pattern, since we're
  changing only one variable at a time via checkboxes or radio buttons.
 */

import { panoptes } from '@zooniverse/panoptes-js'
import auth from 'panoptes-client/lib/auth'

async function updateProjectPreference (newData = {}, projectPreferenceId) {
  const token = await auth.checkBearerToken()
  if (!token) return null

  const authorization = `Bearer ${token}`

  // Fetch latest copy of Project Preference resource, to get details for If-Match header, to make PUT changes.
  const getResponse = await panoptes.get(`/project_preferences/${projectPreferenceId}`, {}, { authorization })

  const headers = {
    authorization,
    etag: getResponse?.headers?.etag
  }

  const putData = {
    project_preferences: newData
  }

  try {
    const response = await panoptes.put(`/project_preferences/${projectPreferenceId}`, putData, headers)
    const updatedResource = response?.body?.project_preferences?.[0]
    return updatedResource
  } catch (error) {
    console.error(error)
    throw error
  }
}

export default updateProjectPreference