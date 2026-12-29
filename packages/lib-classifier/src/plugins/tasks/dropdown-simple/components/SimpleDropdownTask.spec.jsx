import { render, screen, waitFor } from '@testing-library/react'
import { within } from '@testing-library/dom'
import userEvent from '@testing-library/user-event'
import { composeStory } from '@storybook/react'
import Meta, { ShortOptions } from './SimpleDropdownTask.stories'
import { SimpleDropdownTaskMockShort } from './SimpleDropdownTask.mock.js'

describe('Tasks / Simple Dropdown', function () {
  const user = userEvent.setup()

  describe('Short list of options', function () {
    const ShortOptionsStory = composeStory(ShortOptions, Meta)

    beforeEach(function () {
      render(<ShortOptionsStory />)
    })

    it('should render without any option selected', async function () {
      const inputEl = screen.getByPlaceholderText('Choose an answer')
      expect(inputEl.value).to.equal('')
    })

    it('should render the options on click', async function () {
      const inputEl = screen.getByPlaceholderText('Choose an answer')
      await user.click(inputEl)

      const options = screen.getAllByRole('option')

      expect(options.length).to.equal(SimpleDropdownTaskMockShort.options.length)
      expect(within(options[0]).getByText(SimpleDropdownTaskMockShort.options[0])).to.exist
    })
  })

  describe('Keyboard focus', function () {
    const ShortOptionsStory = composeStory(ShortOptions, Meta)

    it('should not trap focus inside the open menu when Tab is pressed', async function () {
      render(<ShortOptionsStory />)
      const inputEl = screen.getByPlaceholderText('Choose an answer')
      await user.click(inputEl)
      // the open menu moves focus to its search input after a short delay
      const menuSearchInput = () => screen.getAllByRole('searchbox').find(el => el !== inputEl)
      await waitFor(() => expect(document.activeElement === menuSearchInput()).to.be.true)

      await user.tab()

      expect(document.activeElement === menuSearchInput(), 'focus should leave the open menu').to.be.false
    })

    it('should select the highlighted option and close the menu when Tab is pressed', async function () {
      render(<ShortOptionsStory />)
      const inputEl = screen.getByPlaceholderText('Choose an answer')
      await user.click(inputEl)
      const menuSearchInput = () => screen.getAllByRole('searchbox').find(el => el !== inputEl)
      await waitFor(() => expect(document.activeElement === menuSearchInput()).to.be.true)
      await user.hover(screen.getAllByRole('option')[0])
      await waitFor(() => expect(document.activeElement.getAttribute('role')).to.equal('option'))

      await user.tab()

      expect(inputEl.value).to.equal(SimpleDropdownTaskMockShort.options[0])
      expect(screen.queryByRole('listbox')).to.be.null
    })
  })
})
