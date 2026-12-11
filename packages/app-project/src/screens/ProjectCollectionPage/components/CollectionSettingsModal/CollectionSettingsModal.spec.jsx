import { composeStory } from '@storybook/react'
import { fireEvent, render, screen } from '@testing-library/react'

import Meta, { NoCollaborators } from './CollectionSettingsModal.stories'

const SettingsStory = composeStory(NoCollaborators, Meta)

describe('Component > CollectionSettingsModal URL preview', function () {
  it('shows the saved URL translation when the collection name is unchanged', function () {
    render(<SettingsStory collectionUrl='/collections/laurendunnigan/existing-slug' />)

    expect(screen.getByText('Collection.CollectionSettingsModal.url')).toBeDefined()
  })

  it('shows the URL preview translation when the collection name changes', function () {
    render(<SettingsStory collectionUrl='/collections/laurendunnigan/existing-slug' />)

    const name = screen.getByLabelText('Collection.CollectionSettingsModal.name')

    fireEvent.change(name, { target: { value: "  Café & Friends / It's Fun!  " } })
    
    expect(screen.getByText('Collection.CollectionSettingsModal.urlPreview')).toBeDefined()
  })
})
