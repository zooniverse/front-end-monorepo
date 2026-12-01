import { Box, FormField } from 'grommet'
import { useTranslation } from 'next-i18next/pages'
import { useState } from 'react'

import CollaboratorSearchInput from './CollaboratorSearchInput'

const users = [
  { id: '1', login: 'birdfan', display_name: 'Bird Fan' },
  { id: '2', login: 'birder', display_name: 'Bird Watcher' },
  { id: '3', login: 'wildlifeobserver', display_name: 'Wildlife Observer' },
  { id: '4', login: 'stargazer', display_name: 'Stargazer' }
]

function SearchInputStory({ searchResults: availableUsers, searchText: initialSearchText, selectedUsers: initialSelectedUsers, ...args }) {
  const { t } = useTranslation('screens')
  const [searchText, setSearchText] = useState(initialSearchText)
  const [selectedUsers, setSelectedUsers] = useState(initialSelectedUsers)
  const query = searchText.trim().toLowerCase()
  const searchResults = availableUsers.filter(user => (
    !selectedUsers.some(selected => selected.id === user.id) &&
    (user.login.toLowerCase().includes(query) || user.display_name.toLowerCase().includes(query))
  ))

  function selectUser(user) {
    setSelectedUsers(previous => [...previous, user])
    setSearchText('')
  }

  function removeUser(id) {
    setSelectedUsers(previous => previous.filter(user => user.id !== id))
  }

  return (
    <Box pad='medium' width={{ max: '640px' }}>
      <FormField htmlFor='collection-settings-search' label={t('Collection.CollectionSettingsModal.searchUsers')}>
        <CollaboratorSearchInput
          {...args}
          onRemoveSelectedUser={removeUser}
          onSearchChange={setSearchText}
          onSelectUser={selectUser}
          searchResults={searchResults}
          searchText={searchText}
          selectedUsers={selectedUsers}
        />
      </FormField>
    </Box>
  )
}

export default {
  title: 'Project App / Screens / Project Collection / CollectionSettingsModal / CollaboratorSearchInput',
  component: CollaboratorSearchInput,
  render: args => <SearchInputStory {...args} />,
  args: {
    searchResults: users,
    searchText: '',
    selectedUsers: []
  }
}

export const Empty = {}

export const WithSelectedUsers = {
  args: { selectedUsers: users.slice(0, 2) }
}

export const Disabled = {
  args: {
    disabled: true,
    selectedUsers: users.slice(0, 2)
  }
}
