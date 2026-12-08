import { composeStory } from '@storybook/react'
import { fireEvent, render, screen } from '@testing-library/react'

import Meta, { NoCollaborators } from './CollectionSettingsModal.stories'

const SettingsStory = composeStory(NoCollaborators, Meta)

describe('Component > CollectionSettingsModal URL preview', function () {
  it('links to the saved URL when the collection name is unchanged', function () {
    render(<SettingsStory collectionUrl='/collections/laurendunnigan/existing-slug' />)

    expect(screen.getByText('Collection.CollectionSettingsModal.url')).toBeDefined()
    expect(screen.getByRole('link', { name: '/collections/laurendunnigan/existing-slug' }).getAttribute('href'))
      .toBe('/collections/laurendunnigan/existing-slug')
  })

  it('shows a non-clickable preview when the collection name changes', function () {
    render(<SettingsStory collectionUrl='/collections/laurendunnigan/existing-slug' />)

    const name = screen.getByLabelText('Collection.CollectionSettingsModal.name')

    fireEvent.change(name, { target: { value: "  Café & Friends / It's Fun!  " } })
    expect(screen.getByText('Collection.CollectionSettingsModal.urlPreview')).toBeDefined()
    const preview = screen.getByText('/collections/laurendunnigan/cafe-and-friends-its-fun')
    expect(preview.tagName).toBe('CODE')
    expect(screen.queryByRole('link', { name: /cafe-and-friends/ })).toBeNull()

    fireEvent.change(name, { target: { value: 'Silly Animals Being Silly' } })
    expect(screen.getByRole('link', { name: '/collections/laurendunnigan/existing-slug' }).getAttribute('href'))
      .toBe('/collections/laurendunnigan/existing-slug')
  })

  it('uses the collection ID in the preview when the changed name produces an empty slug', function () {
    const collection = {
      ...Meta.args.collection,
      display_name: 'Existing name',
      id: '54321'
    }

    render(<SettingsStory collection={collection} collectionUrl='/collections/xyz/existing-slug' />)

    fireEvent.change(screen.getByLabelText('Collection.CollectionSettingsModal.name'), {
      target: { value: '🍕' }
    })

    const preview = screen.getByText('/collections/xyz/54321')
    expect(preview.tagName).toBe('CODE')
    expect(screen.queryByRole('link', { name: /54321/ })).toBeNull()
  })
})
