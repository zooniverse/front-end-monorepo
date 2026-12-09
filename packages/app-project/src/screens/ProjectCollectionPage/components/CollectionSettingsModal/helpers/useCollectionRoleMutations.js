import { panoptes } from '@zooniverse/panoptes-js'
import { useSWRConfig } from 'swr'

import usePanoptesAuthToken from '@hooks/usePanoptesAuthToken'

/**
 * Creates, updates and removes collection roles, then revalidates the cache.
 */
export default function useCollectionRoleMutations({ collectionId }) {
  const token = usePanoptesAuthToken()
  const { mutate } = useSWRConfig()

  async function addCollectionRole(userId) {
    if (!token || !collectionId || !userId) {
      throw new Error('Collection authorization, ID, or user ID is missing')
    }

    const response = await panoptes.post('/collection_roles', {
      collection_roles: {
        roles: ['viewer'],
        links: { collection: collectionId, user: userId }
      }
    }, { authorization: `Bearer ${token}` })
    const collectionRole = response?.body?.collection_roles?.[0]
    if (!collectionRole?.id) throw new Error('Invalid collection role create response')
  }

  async function updateCollectionRole({ role, roleId }) {
    const headers = await getCollectionRoleHeaders(roleId)
    const response = await panoptes.put(`/collection_roles/${roleId}`, {
      collection_roles: { roles: [role] }
    }, headers)
    const collectionRole = response?.body?.collection_roles?.[0]
    if (!collectionRole?.id) throw new Error('Invalid collection role update response')

    await revalidateCollectionRoles()
    return collectionRole
  }

  async function removeCollectionRole({ roleId }) {
    const headers = await getCollectionRoleHeaders(roleId)
    await panoptes.del(`/collection_roles/${roleId}`, {}, headers)
    await revalidateCollectionRoles()
  }

  async function getCollectionRoleHeaders(roleId) {
    if (!token || !roleId) {
      throw new Error('Collection authorization or role ID is missing')
    }

    const authorization = `Bearer ${token}`
    const response = await panoptes.get(`/collection_roles/${roleId}`, {}, { authorization })
    const etag = response?.headers?.etag
    if (!etag) throw new Error('Collection role ETag is missing')
    return { authorization, etag }
  }

  async function addCollectionRoles(users) {
    if (!Array.isArray(users) || users.length === 0) {
      throw new Error('No users selected for addition')
    }

    const addedUserIds = []
    const errors = []
    for (const user of users) {
      try {
        if (!user?.id) throw new Error('A selected user is missing an ID')
        await addCollectionRole(user.id)
        addedUserIds.push(user.id)
      } catch (error) {
        errors.push(error)
      }
    }

    try {
      await revalidateCollectionRoles()
    } catch (error) {
      errors.push(error)
    }

    return { addedUserIds, errors }
  }

  async function revalidateCollectionRoles() {
    await mutate(key => key?.collectionId === collectionId)
  }

  return {
    addCollectionRoles,
    removeCollectionRole,
    updateCollectionRole
  }
}
