import getCollectionRouteSlug from './getCollectionRouteSlug'

describe('helpers > getCollectionRouteSlug', function () {
  it('uses the collection ID when the slug has no collection name', function () {
    expect(getCollectionRouteSlug({ id: '54321', slug: 'xyz/' })).toBe('xyz/54321')
  })

  it('keeps the slug when it has a collection name', function () {
    expect(getCollectionRouteSlug({ id: '54321', slug: 'xyz/my-collection' })).toBe('xyz/my-collection')
  })
})
