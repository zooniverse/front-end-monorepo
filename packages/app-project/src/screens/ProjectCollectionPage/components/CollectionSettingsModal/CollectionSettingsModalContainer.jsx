import { useRouter } from 'next/router'
import { bool, func, shape, string } from 'prop-types'
import { useEffect, useState } from 'react'
import { useTranslation } from 'next-i18next/pages'

import addQueryParams from '@helpers/addQueryParams'

import CollectionSettingsModal from './CollectionSettingsModal'
import getCollectionRouteSlug from './helpers/getCollectionRouteSlug'
import useCollectionMutations from './helpers/useCollectionMutations'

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
  const [loading, setLoading] = useState(false)
  const [isDeleted, setIsDeleted] = useState(false)
  const [error, setError] = useState(null)

  useEffect(function resetCollectionSettings() {
    setIsDeleted(false)
    setError(null)
  }, [collection?.id])

  function handleClose() {
    if (loading) return
    setError(null)
    onClose()
  }

  async function navigate(path) {
    const success = await router.replace(addQueryParams(path))
    if (!success) throw new Error('Collection navigation was cancelled')
  }

  async function saveCollection(data) {
    if (loading || isDeleted) return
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
    if (loading || isDeleted || !window.confirm(t('Collection.CollectionSettingsModal.confirmDelete'))) return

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
    <CollectionSettingsModal
      active={active}
      collection={collection}
      collectionUrl={collectionUrl}
      error={error}
      loading={loading}
      onClose={handleClose}
      onDelete={!isDeleted ? deleteCollection : undefined}
      onSubmit={!isDeleted ? saveCollection : undefined}
    />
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
