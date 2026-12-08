import { Anchor, Form, Paragraph } from 'grommet'
import { Trans, useTranslation } from 'react-i18next'
import { config } from '@zooniverse/panoptes-js'

import BigLabel from '../BigLabel/BigLabel'

function AccountPasswordForm ({
  ...rest
}) {
  const { t } = useTranslation()

  // This should be https://panoptes.zooniverse.org/profile for production.
  // User _should_ already be signed in when they visit this page from
  // www.zooniverse.org, but we can't be 100% sure, so we might need to give
  // them a heads up before redirecting.
  const panoptesProfilePageUrl = `${config.oauth}/profile`
  
  return (
    <Form
      className='AccountPasswordForm'
      {...rest}
    >
      <BigLabel as="h2">
        {t('Settings.AccountSettings.changePassword.title')}
      </BigLabel>
      <Paragraph>
        <Trans
          i18nKey={t('Settings.AccountSettings.changePassword.body')}
          t={t}
          components={[<Anchor key='change-password-link' href={panoptesProfilePageUrl} />]}
        />
      </Paragraph>
    </Form>
  )
}

export default AccountPasswordForm
