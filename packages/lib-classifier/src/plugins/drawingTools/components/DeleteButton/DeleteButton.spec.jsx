import { render, screen } from '@testing-library/react'
import sinon from 'sinon'
import { DeleteButton } from './DeleteButton'

// simple render test - can be removed when 7018 is resolved

describe('Drawing tools > DeleteButton', () => {
  it('should render without crashing', function () {
    const mockMark = {
      deleteButtonPosition: sinon.stub().returns({ x: 30, y: 20 })
    }

    render(
      <svg xmlns='http://www.w3.org/2000/svg'>
        <DeleteButton label='Delete' mark={mockMark} />
      </svg>
    )

    const deleteButton = screen.getByRole('button', {
      name: /delete/i
    })

    expect(deleteButton).to.exist
  })

  it('should have a pointer target large enough to tap', function () {
    const mockMark = {
      deleteButtonPosition: sinon.stub().returns({ x: 30, y: 20 })
    }

    render(
      <svg xmlns='http://www.w3.org/2000/svg'>
        <DeleteButton label='Delete' mark={mockMark} />
      </svg>
    )

    const deleteButton = screen.getByRole('button', {
      name: /delete/i
    })
    const radii = Array.from(deleteButton.querySelectorAll('circle'))
      .map(circle => Number(circle.getAttribute('r')))
    const largestRadius = Math.max(...radii)

    // WCAG 2.2 target size minimum (24 CSS px) needs a hit area in user units
    // larger than the visible icon, so the target is not scaled down with the image.
    expect(largestRadius, `expected ${largestRadius} to be at least 12`).to.be.at.least(12)
  })
})

// import { Point } from '@plugins/drawingTools/models/marks'

// Must be skipped because the above import isn't handled as expected in Vitest's env
// https://github.com/zooniverse/front-end-monorepo/issues/7018
describe.skip('Drawing tools > DeleteButton', function () {
  // const mark = Point.create({ id: 'point1', x: 50, y: 50, toolType: 'point' })

  it('should render without crashing', function () {
    render(
      <svg xmlns='http://www.w3.org/2000/svg'>
        <DeleteButton label='Delete' mark={mark} />
      </svg>
    )

    const deleteButton = screen.getByRole('button', {
      name: /delete/i
    })

    expect(deleteButton).to.exist
  })
})
