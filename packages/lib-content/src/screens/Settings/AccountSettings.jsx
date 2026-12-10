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
import AccountNameForm from './components/AccountNameForm/AccountNameForm'
import AccountCancellationForm from './components/AccountCancellationForm/AccountCancellationForm'
import AccountPasswordForm from './components/AccountPasswordForm/AccountPasswordForm'

function AccountSettings ({
  authUser
}) {
  if (!authUser) return null

  const { i18n, t } = useTranslation()
  const locale = i18n.language
  const localePrefix = locale === 'en' ? '' : `/${locale}`

  const ACTIVE_SECTION = 0
  const sidebarSections = [
    { name: t('Settings.AccountSettings.title'), href: `${localePrefix}/settings` },
    { name: t('Settings.ProfileSettings.title'), href: `${localePrefix}/settings/profile` },
    { name: t('Settings.EmailSettings.title'), href: `${localePrefix}/settings/email` }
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

        <MaxWidthContent className='Account-Settings-Page'>
          <SettingsHeading section='AccountSettings' />

          <AccountNameForm
            authUser={authUser}
            style={{ marginBottom: '20px' }}
          />

          <AccountPasswordForm
            style={{ marginBottom: '10px' }}
          />

          <AccountCancellationForm
            style={{ marginBottom: '10px' }}
          />
          
        </MaxWidthContent>
      </StyledGrid>

    </FormLayout>
  )
}

AccountSettings.propTypes = {
  authUser: shape({
    display_name: string,
    id: string.isRequired,
    login: string,
  })
}

export default AccountSettings
