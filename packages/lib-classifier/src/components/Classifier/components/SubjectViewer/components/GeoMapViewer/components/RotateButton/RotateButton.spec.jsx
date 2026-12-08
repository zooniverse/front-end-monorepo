import { composeStory } from '@storybook/react'
import { render, screen } from '@testing-library/react'

import Meta, { Left, Right } from './RotateButton.stories'

const LeftStory = composeStory(Left, Meta)
const RightStory = composeStory(Right, Meta)

describe('Component > RotateButton', function () {
  it('should show the rotate left button with accessible name', function () {
    render(<LeftStory />)
    expect(screen.getByRole('button', { name: 'Rotate left' })).to.exist
  })

  it('should show the rotate right button with accessible name', function () {
    render(<RightStory />)
    expect(screen.getByRole('button', { name: 'Rotate right' })).to.exist
  })
})
