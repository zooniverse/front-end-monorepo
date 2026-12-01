'use client'

import { Box } from 'grommet'
import { shape, string } from 'prop-types'
import { useTranslation } from 'react-i18next'

import {
  StickyBox,
  StickySidebar,
  StyledGrid
} from '@components/SharedStyledComponents/SharedStyledComponents'
import DropdownNav from '@components/DropdownNav/DropdownNav'
import FormLayout from '@components/PageLayout/FormLayout'
import MaxWidthContent from '@components/MaxWidthContent/MaxWidthContent'

import SettingsHeading from './components/SettingsHeading/SettingsHeading'
import AccountEmailForm from './components/AccountEmailForm/AccountEmailForm'
import TalkPreferenceForm from './components/TalkPreferenceForm/TalkPreferenceForm'
import ProjectPreferencesForm from './components/ProjectPreferencesForm/ProjectPreferencesForm'
import ZooniverseEmailPreferenceForm from './components/ZooniverseEmailPreferenceForm/ZooniverseEmailPreferenceForm'

function EmailSettings ({
  authUser
}) {
  if (!authUser) return null

  const { t } = useTranslation()

  const ACTIVE_SECTION = 2
  const sidebarSections = [
    { name: t('Settings.AccountSettings.title'), href: '/settings' },
    { name: t('Settings.ProfileSettings.title'), href: '/settings/profile' },
    { name: t('Settings.EmailSettings.title'), href: '/settings/email' }
  ]

  return (
    <FormLayout>

      <StickyBox background={{ dark: 'dark-3', light: 'neutral-6' }}>
        <DropdownNav
          activeSection={ACTIVE_SECTION}
          sidebarLabel={t('Settings.common.sidebar')}
          sections={sidebarSections}
        />
      </StickyBox>

      <StyledGrid>
        <Box as='aside' align='center'>
          <StickySidebar
            activeSection={ACTIVE_SECTION}
            ariaLabel={t('Settings.common.sidebar')}
            sections={sidebarSections}
          />
        </Box>

        <MaxWidthContent
          className='Email-Settings-Page'
          color={{ light: 'black', dark: 'white' }}
        >
          <SettingsHeading section='EmailSettings' />

          <AccountEmailForm
            authUser={authUser}
          />

          <ZooniverseEmailPreferenceForm
            authUser={authUser}
            heading={t('Settings.EmailSettings.generalEmailPreference.title')}
            fields={[
              'global_email_communication',
              'beta_email_communication',
            ]}
          />

          <ZooniverseEmailPreferenceForm
            authUser={authUser}
            heading={t('Settings.EmailSettings.partnerEmailPreference.title')}
            fields={[
              'nasa_email_communication',
            ]}
          />

          <TalkPreferenceForm
            authUser={authUser}
          />

          <ZooniverseEmailPreferenceForm
            authUser={authUser}
            heading={t('Settings.EmailSettings.projectEmailPreference.title')}
            fields={[
              'project_email_communication',
            ]}
          />

          <ProjectPreferencesForm
            authUser={authUser}
            heading={t('Settings.EmailSettings.projectEmailPreference.title')}
            fields={[
              'project_email_communication',
            ]}
            style={{ 'margin-top': '-10px' }}  // Visual tweak to avoid excessive space.
          />
          
        </MaxWidthContent>
      </StyledGrid>

    </FormLayout>
  )
}

EmailSettings.propTypes = {
  authUser: shape({
    display_name: string,
    id: string.isRequired,
    login: string,
  })
}

export default EmailSettings
