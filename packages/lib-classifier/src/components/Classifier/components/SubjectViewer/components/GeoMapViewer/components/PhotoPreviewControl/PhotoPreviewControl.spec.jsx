import { fireEvent, render, screen } from '@testing-library/react'

import PhotoPreviewControl from './PhotoPreviewControl'

describe('Component > GeoMapViewer > PhotoPreviewControl', function () {
  function setup(props = {}) {
    const calls = { toggles: [], opacities: [] }
    render(
      <PhotoPreviewControl
        opacity={0.6}
        pairCount={0}
        placedFrom='subject'
        onOpacityChange={opacity => calls.opacities.push(opacity)}
        onToggle={isShown => calls.toggles.push(isShown)}
        {...props}
      />
    )
    return calls
  }

  it('should show a switch that is off', function () {
    setup()
    expect(screen.getByRole('checkbox', { name: 'Preview photo on map' }).checked).to.equal(false)
  })

  it('should report the switch being turned on', function () {
    const calls = setup()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Preview photo on map' }))
    expect(calls.toggles).to.deep.equal([true])
  })

  it('should say when the photo is placed from the subject', function () {
    setup()
    expect(screen.getByText('Placed from the earlier rough fit')).to.exist
  })

  it('should say when the photo is placed from the drawn pairs', function () {
    setup({ pairCount: 5, placedFrom: 'pairs' })
    expect(screen.getByText('Placed from your 5 pairs')).to.exist
  })

  it('should lock the switch and ask for pairs when there is nothing to place the photo from', function () {
    setup({ pairCount: 1, pairsNeeded: 3, placedFrom: null })
    expect(screen.getByRole('checkbox', { name: 'Preview photo on map' }).disabled).to.equal(true)
    expect(screen.getByText('Mark 3 pairs to preview')).to.exist
  })

  it('should ask for as many pairs as the fit needs', function () {
    setup({ pairCount: 1, pairsNeeded: 2, placedFrom: null })
    expect(screen.getByText('Mark 2 pairs to preview')).to.exist
  })

  it('should lock the opacity slider while the preview is off', function () {
    setup()
    expect(screen.getByRole('slider', { name: 'Photo opacity' }).disabled).to.equal(true)
  })

  it('should show the opacity as a percentage while the preview is on', function () {
    setup({ isShown: true })
    expect(screen.getByText('Photo opacity: 60%')).to.exist
    expect(screen.getByRole('slider', { name: 'Photo opacity' }).value).to.equal('60')
  })

  it('should report a moved opacity slider as a fraction', function () {
    const calls = setup({ isShown: true })
    fireEvent.change(screen.getByRole('slider', { name: 'Photo opacity' }), { target: { value: '25' } })
    expect(calls.opacities).to.deep.equal([0.25])
  })
})
