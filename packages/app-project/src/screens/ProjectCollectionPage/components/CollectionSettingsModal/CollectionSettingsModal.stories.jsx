import { useState } from 'react'

import CollectionSettingsModal from './CollectionSettingsModal'
import CollectionSettingsForm from './components/CollectionSettingsForm'
import CollaboratorsSection from './components/CollaboratorsSection'

const collection = {
  description: 'Collection or favorites description here. This is an area where volunteers can describe the relationship between the subjects they have chosen. Collection or favorites description here. A place where volunteers can describe the relationship between the subjects they have chosen.',
  display_name: 'Silly Animals Being Silly',
  private: false
}

const collaborators = [
  { id: '1', userId: 'user1', display_name: 'Viewer 1', login: 'userviewer1', role: 'viewer' },
  { id: '2', userId: 'user2', display_name: 'Contributor 1', login: 'usercontributor1', role: 'contributor' },
  { id: '3', userId: 'user3', display_name: 'Collaborator 1', login: 'usercollaborator1', role: 'collaborator' }
]

function SettingsStory({ collaborators: initialCollaborators, ...args }) {
  const [currentCollection, setCurrentCollection] = useState(args.collection)
  const [currentCollaborators, setCurrentCollaborators] = useState(initialCollaborators)
  const [collaboratorError, setCollaboratorError] = useState(null)

  function handleRoleChange(id, role) {
    setCurrentCollaborators(previous => previous.map(collaborator => (
      collaborator.id === id ? { ...collaborator, role } : collaborator
    )))
  }

  function handleRemove(id) {
    setCurrentCollaborators(previous => previous.filter(collaborator => collaborator.id !== id))
  }

  function handleAddCollaborators(users) {
    const existingIds = new Set(currentCollaborators.map(collaborator => collaborator.userId))
    const newUsers = users.filter(user => !existingIds.has(user.id))
    setCollaboratorError(newUsers.length === users.length ? null : 'addCollaboratorError')
    setCurrentCollaborators(previous => [...previous, ...newUsers.map(user => ({
      id: user.id,
      userId: user.id,
      display_name: user.display_name,
      login: user.login,
      role: 'viewer'
    }))])
    return newUsers.map(user => user.id)
  }

  function handleSubmit(value) {
    setCurrentCollection(value)
  }

  return (
    <CollectionSettingsModal active onClose={() => true}>
      <CollectionSettingsForm
        collection={currentCollection}
        collectionUrl={args.collectionUrl}
        error={args.error}
        loading={args.loading}
        onClose={() => true}
        onDelete={() => true}
        onSubmit={handleSubmit}
      >
        <CollaboratorsSection
          canAddCollaborators={args.isCollaboratorDataReady}
          collaborators={currentCollaborators}
          error={collaboratorError}
          isLoadingCollaborators={args.isLoadingCollaborators}
          isMutating={args.isCollaboratorMutating}
          loading={args.loading}
          onAddCollaborators={handleAddCollaborators}
          onRemoveCollaborator={handleRemove}
          onRoleChange={handleRoleChange}
        />
      </CollectionSettingsForm>
    </CollectionSettingsModal>
  )
}

export default {
  title: 'Project App / Screens / Project Collection / CollectionSettingsModal',
  component: CollectionSettingsModal,
  render: args => <SettingsStory {...args} />,
  args: {
    collection,
    collectionUrl: '/collections/laurendunnigan/silly-animals-being-silly',
    collaborators: []
  }
}

export const NoCollaborators = {}

export const WithCollaborators = {
  args: { collaborators }
}

export const PaginatedCollaborators = {
  args: {
    collaborators: Array.from({ length: 12 }, (_, index) => ({
      id: `${index + 1}`,
      userId: `user${index + 1}`,
      display_name: `Viewer ${index + 1}`,
      login: `userviewer${index + 1}`,
      role: 'viewer'
    }))
  }
}

export const PrivateCollection = {
  args: {
    collection: { ...collection, private: true },
    collaborators
  }
}
