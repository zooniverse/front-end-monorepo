import { useRouter } from 'next/router'
import { bool, func, shape, string } from 'prop-types'
import { useEffect, useState } from 'react'
import { useTranslation } from 'next-i18next/pages'

import addQueryParams from '@helpers/addQueryParams'
import { useCollectionRoles, usePanoptesUsers } from '@hooks'

import { getHighestCollectionRole } from '../../helpers/getCollectionRole'
import CollectionSettingsModal from './CollectionSettingsModal'
import getCollectionRouteSlug from './helpers/getCollectionRouteSlug'
import useCollectionMutations from './helpers/useCollectionMutations'
import useCollectionRoleMutations from './helpers/useCollectionRoleMutations'
import CollectionSettingsForm from './components/CollectionSettingsForm'
import CollaboratorsSection from './components/CollaboratorsSection'

function CollectionSettingsModalContainer({
  active = false,
  collection,
  collectionUrl,
  onClose,
  projectSlug,
  slug
}) {
  const { t } = useTranslation('screens')
  const router = useRouter()
  const {
    cacheUpdatedCollection,
    clearDeletedCollection,
    deleteCollection: deleteCollectionRequest,
    updateCollection
  } = useCollectionMutations({ collectionId: collection.id, slug })
  const {
    data: collectionRoles,
    error: collectionRolesError,
    isLoading: isLoadingCollectionRoles
  } = useCollectionRoles({ collectionId: collection.id })
  const collaboratorUserIds = [...new Set((collectionRoles || [])
    .filter(roleSet => getHighestCollectionRole(roleSet.roles) !== 'owner')
    .map(roleSet => roleSet.links?.owner?.id)
    .filter(Boolean))]
  const {
    data: collaboratorUsers,
    error: collaboratorUsersError,
    isLoading: isLoadingCollaboratorUsers
  } = usePanoptesUsers(active ? { id: collaboratorUserIds.join(',') } : null)
  const {
    addCollectionRoles,
    removeCollectionRole,
    updateCollectionRole
  } = useCollectionRoleMutations({
    collectionId: collection.id
  })
  const [loading, setLoading] = useState(false)
  const [isCollaboratorMutating, setIsCollaboratorMutating] = useState(false)
  const [collaboratorError, setCollaboratorError] = useState(null)
  const [isDeleted, setIsDeleted] = useState(false)
  const [error, setError] = useState(null)

  const collaborators = (collectionRoles || []).flatMap(roleSet => {
    const userId = roleSet.links?.owner?.id
    const user = collaboratorUsers?.find(item => item.id === userId)
    const role = getHighestCollectionRole(roleSet.roles)
    if (role === 'owner' || !roleSet.id || !user || !role) return []

    return [{
      display_name: user.display_name,
      id: roleSet.id,
      login: user.login,
      role,
      userId
    }]
  })
  const isLoadingCollaborators = isLoadingCollectionRoles ||
    (collaboratorUserIds.length > 0 && isLoadingCollaboratorUsers)
  const isCollaboratorDataReady = Boolean(collectionRoles) &&
    (collaboratorUserIds.length === 0 || Boolean(collaboratorUsers)) &&
    !collectionRolesError &&
    !collaboratorUsersError

  useEffect(function resetCollectionSettings() {
    setIsDeleted(false)
    setError(null)
    setCollaboratorError(null)
  }, [collection?.id])

  useEffect(function clearCollaboratorErrorWhenClosed() {
    if (!active && collaboratorError) setCollaboratorError(null)
  }, [active, collaboratorError])

  function handleClose() {
    if (loading || isCollaboratorMutating) return
    setError(null)
    onClose()
  }

  async function runCollaboratorMutation(mutation, errorKey = 'collaboratorError') {
    if (loading || isDeleted || isCollaboratorMutating) return false
    setIsCollaboratorMutating(true)
    setCollaboratorError(null)
    try {
      return (await mutation()) ?? true
    } catch (mutationError) {
      console.error(mutationError)
      setCollaboratorError(errorKey)
      return false
    } finally {
      setIsCollaboratorMutating(false)
    }
  }

  async function addCollaborators(users) {
    if (!Array.isArray(users) || users.length === 0) return []
    const result = await runCollaboratorMutation(() => addCollectionRoles(users), 'addCollaboratorError')
    if (!result) return []
    if (result.errors.length) {
      result.errors.forEach(error => console.error(error))
      setCollaboratorError('addCollaboratorError')
    }
    return result.addedUserIds
  }

  function changeCollaboratorRole(roleId, role) {
    return runCollaboratorMutation(() => updateCollectionRole({ role, roleId }))
  }

  function removeCollaborator(roleId) {
    return runCollaboratorMutation(() => removeCollectionRole({ roleId }))
  }

  async function navigate(path) {
    const success = await router.replace(addQueryParams(path))
    if (!success) throw new Error('Collection navigation was cancelled')
  }

  async function saveCollection(data) {
    if (loading || isDeleted || isCollaboratorMutating) return
    if (data.display_name !== collection.display_name &&
      !window.confirm(t('Collection.CollectionSettingsModal.confirmNameChange'))) return

    setLoading(true)
    setError(null)
    let updatedCollection
    try {
      updatedCollection = await updateCollection(data)
    } catch (saveError) {
      console.error(saveError)
      setError('saveError')
      setLoading(false)
      return
    }

    try {
      const collectionSlug = getCollectionRouteSlug(updatedCollection)
      if (collectionSlug !== slug) {
        await cacheUpdatedCollection(updatedCollection, collectionSlug)
        await navigate(`/${projectSlug}/collections/${collectionSlug}`)
      }
      onClose()
    } catch (navigationError) {
      console.error(navigationError)
      setError('navigationError')
    } finally {
      setLoading(false)
    }
  }

  async function deleteCollection() {
    if (loading || isDeleted || isCollaboratorMutating || !window.confirm(t('Collection.CollectionSettingsModal.confirmDelete'))) return

    setLoading(true)
    setError(null)
    try {
      await deleteCollectionRequest()
      setIsDeleted(true)
    } catch (deleteError) {
      console.error(deleteError)
      setError('deleteError')
      setLoading(false)
      return
    }

    try {
      await navigate(`/${projectSlug}/collections`)
      await clearDeletedCollection()
      onClose()
    } catch (navigationError) {
      console.error(navigationError)
      setError('navigationError')
    } finally {
      setLoading(false)
    }
  }

  return (
    <CollectionSettingsModal active={active} onClose={handleClose}>
      <CollectionSettingsForm
        collection={collection}
        collectionUrl={collectionUrl}
        error={error}
        loading={loading || isCollaboratorMutating}
        onClose={handleClose}
        onDelete={!isDeleted ? deleteCollection : undefined}
        onSubmit={!isDeleted ? saveCollection : undefined}
      >
        <CollaboratorsSection
          canAddCollaborators={isCollaboratorDataReady}
          collaborators={collaborators}
          error={collaboratorError || (collectionRolesError || collaboratorUsersError ? 'collaboratorLoadError' : null)}
          isLoadingCollaborators={isLoadingCollaborators}
          isMutating={isCollaboratorMutating}
          loading={loading || isCollaboratorMutating}
          onAddCollaborators={addCollaborators}
          onRemoveCollaborator={removeCollaborator}
          onRoleChange={changeCollaboratorRole}
        />
      </CollectionSettingsForm>
    </CollectionSettingsModal>
  )
}

CollectionSettingsModalContainer.propTypes = {
  active: bool,
  collection: shape({
    display_name: string,
    id: string
  }),
  collectionUrl: string,
  onClose: func,
  projectSlug: string,
  slug: string
}

export default CollectionSettingsModalContainer
