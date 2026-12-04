import {
  Box,
  TextInput
} from 'grommet'
import { arrayOf, bool, func, shape, string } from 'prop-types'
import { useRef } from 'react'

import SelectedUserPill from '../SelectedUserPill'

function CollaboratorSearchInput({
  disabled = false,
  onRemoveSelectedUser,
  onSearchChange,
  onSelectUser,
  searchResults,
  searchText,
  selectedUsers
}) {
  const boxRef = useRef()
  const suggestions = searchText.trim()
    ? searchResults.map(user => ({
        label: `@${user.login}: ${user.display_name}`,
        value: user.id,
        user
      }))
    : []

  function handleKeyDown(event) {
    if (event.target.id === 'collection-settings-search' && event.key === 'Enter') {
      event.preventDefault()
    }
  }

  return (
    <Box
      ref={boxRef}
      align='center'
      background={{ dark: 'dark-2', light: 'neutral-6' }}
      direction='row'
      gap='8px'
      minHeight='40px'
      pad={{ horizontal: '8px', vertical: '3px' }}
      round='4px'
      width='100%'
      wrap
    >
      {selectedUsers.map(user => (
        <SelectedUserPill
          key={user.id}
          onRemove={onRemoveSelectedUser}
          user={user}
        />
      ))}
      <Box basis='120px' flex={{ grow: 1, shrink: 1 }} width={{ min: '90px' }}>
        <TextInput
          disabled={disabled}
          dropTarget={boxRef.current}
          focusIndicator={false}
          id='collection-settings-search'
          onChange={event => onSearchChange(event.target.value)}
          onKeyDown={handleKeyDown}
          onSuggestionSelect={event => onSelectUser(event.suggestion.user)}
          plain='full'
          suggestions={suggestions}
          size='16px'
          type='search'
          value={searchText}
        />
      </Box>
    </Box>
  )
}

CollaboratorSearchInput.propTypes = {
  disabled: bool,
  onRemoveSelectedUser: func,
  onSearchChange: func,
  onSelectUser: func,
  searchResults: arrayOf(shape({
    display_name: string,
    id: string,
    login: string
  })),
  searchText: string,
  selectedUsers: arrayOf(shape({
    display_name: string,
    id: string,
    login: string
  }))
}

export default CollaboratorSearchInput
