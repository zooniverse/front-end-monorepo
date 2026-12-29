import { composeStories } from '@storybook/react'
import { within } from '@testing-library/dom'
import { render, screen } from '@testing-library/react'
import nock from 'nock'

import * as Stories from './ProjectHeader.stories'
const {
  AdminMode,
  DefaultWorkflow,
  ExternalRedirect,
  InBeta,
  LaunchApproved,
  LoggedIn,
  MultipleLanguages,
  NotLoggedIn,
  OrganizationLink
} = composeStories(Stories)

describe('Component > ProjectHeader', function () {
  let languageButton, navMenu, projectAvatar, projectBackground, projectTitle, organizationLink

  before(function () {
    nock('https://talk-staging.zooniverse.org')
    .persist()
    .get('/notifications')
    .query(true)
    .reply(200, {})
    .get('/conversations')
    .query(true)
    .reply(200, {})
  })

  after(function () {
    nock.cleanAll()
  })

  describe('default behaviour', function () {
    before(function () {
      render(<NotLoggedIn />)
      projectAvatar = screen.getByRole('img', { name: 'ProjectHeader.Avatar.alt' })
      projectBackground = document.querySelector(`div[aria-hidden] div[data-src='https://panoptes-uploads.zooniverse.org/project_background/7a3c6210-f97d-4f40-9ab4-8da30772ee01.jpeg']`)
      projectTitle = screen.getByRole('heading', { level: 1, name: 'Snapshot Serengeti' })
      navMenu = screen.getByRole('navigation', { name: 'ProjectHeader.ProjectNav.ariaLabel' })
      languageButton = screen.queryByRole('button', { name: 'ProjectHeader.LocaleSwitcher.label'})
      organizationLink = screen.queryByRole('link', { name: 'Snapshot Safari' })
    })

    it('should display the project title', function () {
      expect(projectTitle).toBeDefined()
    })

    it('should show the project avatar', function () {
      expect(projectAvatar).toBeDefined()
    })

    it('should show the project background', function () {
      expect(projectBackground).toBeDefined()
    })

    it('should show the project navigation menu', function () {
      expect(navMenu).toBeDefined()
    })

    it('should not show the language menu button', function () {
      expect(languageButton).to.equal(null)
    })

    it('should not show the organization link', function () {
      expect(organizationLink).to.equal(null)
    })
  })

  describe('when not logged in', function () {
    let navLinks

    before(function () {
      render(<NotLoggedIn />)
      const navMenu = screen.getByRole('navigation', { name: 'ProjectHeader.ProjectNav.ariaLabel' })
      navLinks = within(navMenu).getAllByRole('link')
    })

    it('should display the default nav links', function () {
      expect(navLinks.length).to.be.above(0)
      expect(navLinks[0].href).to.equal('https://localhost/zooniverse/snapshot-serengeti/about/research')
      expect(navLinks[navLinks.length - 1].href).to.equal(
        'https://localhost/projects/zooniverse/snapshot-serengeti/collections'
      )
    })
  })

  describe('when logged in', function () {
    it('should include recents in the project navigation', function () {
      render(<LoggedIn />)
      const navMenu = screen.getByRole('navigation', { name: 'ProjectHeader.ProjectNav.ariaLabel' })
      const navLinks = within(navMenu).getAllByRole('link')

      expect(navLinks.length).to.be.above(0)
      expect(navLinks[0].href).to.equal('https://localhost/zooniverse/snapshot-serengeti/about/research')
      expect(navLinks[navLinks.length - 1].href).to.equal('https://localhost/projects/zooniverse/snapshot-serengeti/recents')
    })
  })

  describe('in beta', function () {
    let approvedIcon, underReviewLabel

    before(function () {
      render(<InBeta />)
      approvedIcon = screen.queryByLabelText('ProjectHeader.ApprovedIcon.title')
      underReviewLabel = screen.queryByText('ProjectHeader.UnderReviewLabel.underReview')
    })

    it('should show the Under Review label', function () {
      expect(underReviewLabel).toBeDefined()
    })

    it('should not show the approved badge', function () {
      expect(approvedIcon).to.equal(null)
    })
  })

  describe('launch approved', function () {
    let approvedIcon, underReviewLabel

    before(function () {
      render(<LaunchApproved />)
      approvedIcon = screen.queryByLabelText('ProjectHeader.ApprovedIcon.title')
      underReviewLabel = screen.queryByText('ProjectHeader.UnderReviewLabel.underReview')
    })

    it('should not show the Under Review label', function () {
      expect(underReviewLabel).to.equal(null)
    })

    it('should show the approved badge', function () {
      expect(approvedIcon).toBeDefined()
    })
  })

  describe('in admin mode', function () {
    it('should show the admin page link', function () {
      render(<AdminMode />)
      const navMenu = screen.getByRole('navigation', { name: 'ProjectHeader.ProjectNav.ariaLabel' })
      const navLinks = within(navMenu).getAllByRole('link')

      expect(navLinks.length).to.be.above(0)
      expect(navLinks[0].href).to.equal('https://localhost/zooniverse/snapshot-serengeti/about/research')
      expect(navLinks[navLinks.length - 1].href).to.equal('https://www.zooniverse.org/admin/project_status/zooniverse/snapshot-serengeti')
    })
  })

  describe('with a default workflow', function () {
    it('should display a workflow-specific classify link', function () {
      render(<DefaultWorkflow />)
      const navMenu = screen.getByRole('navigation', { name: 'ProjectHeader.ProjectNav.ariaLabel' })
      const navLinks = within(navMenu).getAllByRole('link')

      expect(navLinks.length).to.be.above(0)
      expect(navLinks[0].href).to.equal('https://localhost/zooniverse/snapshot-serengeti/about/research')
      expect(navLinks[1].href).to.equal('https://localhost/zooniverse/snapshot-serengeti/classify/workflow/1234')
    })
  })

  describe('with multiple languages', function () {
    let languageButton

    before(function () {
      render(<MultipleLanguages />)
      languageButton = screen.getByRole('button', { name: 'ProjectHeader.LocaleSwitcher.label'})
    })

    it('should show the language menu button', async function () {
      expect(languageButton).toBeDefined()
    })
  })

  describe('with an external redirect', function () {
    let navLinks, titleLink

    before(function () {
      render(<ExternalRedirect />)
      const navMenu = screen.getByRole('navigation', { name: 'ProjectHeader.ProjectNav.ariaLabel' })
      navLinks = within(navMenu).getAllByRole('link')
      titleLink = screen.getByRole('link', { name: 'Sunspotter' })
    })

    it('should link the project title to the external site', function () {
      expect(titleLink.href).to.equal('http://sunspotter.org/#/')
    })

    it('should show an external link icon on the project title', function () {
      expect(titleLink.querySelector('svg')).to.not.equal(null)
    })

    it('should not link to the about pages', function () {
      const aboutLink = navLinks.find(link => link.textContent === 'ProjectHeader.about')
      expect(aboutLink).to.equal(undefined)
    })

    it('should link classify to the external site', function () {
      expect(navLinks[0].textContent).to.equal('ProjectHeader.classify')
      expect(navLinks[0].href).to.equal('http://sunspotter.org/#/classify')
    })

    it('should show an external link icon on the classify link only', function () {
      const withIcon = navLinks.filter(link => link.querySelector('svg'))
      expect(withIcon).to.deep.equal([navLinks[0]])
    })
  })

  describe('with an organization', function () {
    let organizationLink

    before(function () {
      render(<OrganizationLink />)
      organizationLink = screen.getByRole('link', { name: 'Snapshot Safari' })
    })

    it('should show the organization link', async function () {
      expect(organizationLink).toBeDefined()
    })
  })
})
