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

import CollaboratorRow from './components/CollaboratorRow'
import CollaboratorSearchInput from './components/CollaboratorSearchInput'
import SectionLabel from '../SectionLabel'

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
  const [searchText, setSearchText] = useState('')
  const [selectedUsers, setSelectedUsers] = useState([])
  const { data: users, error: searchError, isLoading: isSearching } = usePanoptesUsers({ search: searchText })
  const selectedUserIds = new Set(selectedUsers.map(user => user.id))
  const searchResults = (users || []).filter(user => !selectedUserIds.has(user.id))

  function handleSearch(search) {
    setSearchText(search)
  }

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
    const success = await onAddCollaborators?.(selectedUsers)
    if (success) {
      setSelectedUsers([])
    }
  }

  function getAddButtonLabel() {
    if (!isMutating) return t('Collection.CollectionSettingsModal.addCollaborators')
    return t('Collection.CollectionSettingsModal.addingCollaborators')
  }

  return (
    <Box border={{ side: 'top', color: { dark: 'dark-5', light: 'light-5' } }} gap='small' pad={{ top: 'small' }}>
      <SectionLabel>
        {t(`Collection.CollectionSettingsModal.collaborators`)}
      </SectionLabel>
      <ThemeContext.Extend value={searchFieldTheme}>
        <FormField
          htmlFor='collection-settings-search'
          label={(
            <Text color={{ dark: 'neutral-6', light: 'dark-5' }} size='12px'>
              {t(`Collection.CollectionSettingsModal.searchUsers`)}
            </Text>
          )}
          margin='none'
        >
          <CollaboratorSearchInput
            disabled={loading || isMutating}
            onRemoveSelectedUser={removeSelectedUser}
            onSearchChange={handleSearch}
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
        onClick={handleAdd}
        round='4px'
        type='button'
      />
      {error && (
        <Text color='status-error' role='alert'>
          {t(`Collection.CollectionSettingsModal.${error}`)}
        </Text>
      )}
      {collaborators.length > 0 && (
        <Box
          as='ul'
          background={{ dark: 'transparent', light: 'white' }}
          border={{ color: { dark: 'dark-5', light: 'light-5' }, size: 'xsmall' }}
          gap='15px'
          margin='none'
          pad={{ horizontal: '10px', vertical: '15px' }}
          round='4px'
        >
          {collaborators.map(collaborator => (
            <CollaboratorRow
              key={collaborator.id}
              collaborator={collaborator}
              disabled={loading || isMutating}
              onRemoveCollaborator={onRemoveCollaborator}
              onRoleChange={onRoleChange}
            />
          ))}
        </Box>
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
