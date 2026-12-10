import {
  Box,
  Button,
  FormField,
  Text,
  ThemeContext
} from 'grommet'
import { arrayOf, bool, func, oneOf, shape, string } from 'prop-types'
import { useState } from 'react'
import { useTranslation } from 'next-i18next/pages'

import usePanoptesUsers from '@hooks/usePanoptesUsers'
import Pagination from '@shared/components/Pagination'

import CollaboratorRow from './components/CollaboratorRow'
import CollaboratorSearchInput from './components/CollaboratorSearchInput'
import SectionLabel from '../SectionLabel'

const COLLABORATORS_PAGE_SIZE = 5

const searchFieldTheme = {
  global: {
    colors: {
      focus: { dark: 'accent-1', light: 'neutral-1' }
    }
  }
}

function CollaboratorsSection({
  canAddCollaborators = true,
  collaborators,
  error,
  isMutating = false,
  isLoadingCollaborators = false,
  loading = false,
  onAddCollaborators,
  onRemoveCollaborator,
  onRoleChange
}) {
  const { t } = useTranslation('screens')
  const [page, setPage] = useState(1)
  const [searchText, setSearchText] = useState('')
  const [selectedUsers, setSelectedUsers] = useState([])
  const { data: users, error: searchError, isLoading: isSearching } = usePanoptesUsers({ search: searchText })
  const selectedUserIds = new Set(selectedUsers.map(user => user.id))
  const searchResults = (users || []).filter(user => !selectedUserIds.has(user.id))
  const pageCount = Math.max(1, Math.ceil(collaborators.length / COLLABORATORS_PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const pageStart = (currentPage - 1) * COLLABORATORS_PAGE_SIZE
  const visibleCollaborators = collaborators.slice(pageStart, pageStart + COLLABORATORS_PAGE_SIZE)

  function selectUser(user) {
    setSelectedUsers(previous => (
      previous.some(selectedUser => selectedUser.id === user.id)
        ? previous
        : [...previous, user]
    ))
    setSearchText('')
  }

  function removeSelectedUser(userId) {
    setSelectedUsers(previous => previous.filter(user => user.id !== userId))
  }

  async function handleAdd() {
    const addedUserIds = await onAddCollaborators?.(selectedUsers)
    if (addedUserIds?.length) {
      setSelectedUsers(previous => previous.filter(user => !addedUserIds.includes(user.id)))
    }
  }

  function getAddButtonLabel() {
    if (!isMutating) return t('Collection.CollectionSettingsModal.addCollaborators')
    return t('Collection.CollectionSettingsModal.addingCollaborators')
  }

  return (
    <Box
      border={{
        side: 'top',
        color: { dark: 'dark-5', light: 'light-5' }
      }}
      flex={false}
      gap='small'
      pad={{
        bottom: pageCount > 1 ? 'none' : 'small',
        top: 'small'
      }}
    >
      <Box gap='xsmall'>
        <SectionLabel>
          {t(`Collection.CollectionSettingsModal.collaborators`)}
        </SectionLabel>
        <ThemeContext.Extend value={searchFieldTheme}>
          <FormField
            htmlFor='collection-settings-search'
            label={(
              <Text
                color={{ dark: 'neutral-6', light: 'dark-5' }}
                size='0.75rem'
              >
                {t(`Collection.CollectionSettingsModal.searchUsers`)}
              </Text>
            )}
            margin='none'
          >
            <CollaboratorSearchInput
              disabled={loading || isMutating}
              onRemoveSelectedUser={removeSelectedUser}
              onSearchChange={setSearchText}
              onSelectUser={selectUser}
              searchResults={searchResults}
              searchText={searchText}
              selectedUsers={selectedUsers}
            />
          </FormField>
        </ThemeContext.Extend>
        {isSearching && (
          <Text aria-live='polite' size='small'>
            {t('Collection.CollectionSettingsModal.searchingUsers')}
          </Text>
        )}
        {isLoadingCollaborators && (
          <Text aria-live='polite' size='small'>
            {t('Collection.CollectionSettingsModal.loadingCollaborators')}
          </Text>
        )}
        {!isSearching && searchText.trim() && !searchError && users && users.length === 0 && (
          <Text aria-live='polite' size='small'>
            {t('Collection.CollectionSettingsModal.noUsersFound')}
          </Text>
        )}
        {searchError && (
          <Text color='status-error' role='alert'>
            {t('Collection.CollectionSettingsModal.userSearchError')}
          </Text>
        )}
        <Button
          alignSelf='start'
          disabled={!onAddCollaborators || !selectedUsers.length || !canAddCollaborators || loading || isMutating || isLoadingCollaborators}
          label={getAddButtonLabel()}
          margin='none'
          onClick={handleAdd}
          round='4px'
          type='button'
        />
        {error && (
          <Text color='status-critical' role='alert'>
            {t(`Collection.CollectionSettingsModal.${error}`)}
          </Text>
        )}
      </Box>
      {collaborators.length > 0 && (
        <>
          <Box
            as='ul'
            background={{ dark: 'transparent', light: 'white' }}
            border={{ color: { dark: 'dark-5', light: 'light-5' }, size: 'xsmall' }}
            margin='none'
            pad={{ horizontal: '10px', vertical: '15px' }}
            round='4px'
          >
            {visibleCollaborators.map(collaborator => (
              <CollaboratorRow
                key={collaborator.id}
                collaborator={collaborator}
                disabled={loading || isMutating}
                onRemoveCollaborator={onRemoveCollaborator}
                onRoleChange={onRoleChange}
              />
            ))}
          </Box>
          {pageCount > 1 && (
            <Pagination page={currentPage} pageCount={pageCount} setPage={setPage} />
          )}
        </>
      )}
    </Box>
  )
}

CollaboratorsSection.propTypes = {
  canAddCollaborators: bool,
  collaborators: arrayOf(shape({
    display_name: string,
    id: string,
    login: string,
    role: oneOf(['collaborator', 'contributor', 'viewer']),
    userId: string
  })),
  error: string,
  isMutating: bool,
  isLoadingCollaborators: bool,
  loading: bool,
  onAddCollaborators: func,
  onRemoveCollaborator: func,
  onRoleChange: func
}

export default CollaboratorsSection
