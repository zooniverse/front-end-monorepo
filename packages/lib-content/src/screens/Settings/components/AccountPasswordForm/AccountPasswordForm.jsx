import { Anchor, Form, Paragraph } from 'grommet'
import { Trans, useTranslation } from 'react-i18next'
import { config } from '@zooniverse/panoptes-js'

import BigLabel from '../BigLabel/BigLabel'

function AccountPasswordForm ({
  ...rest
}) {
  const { t } = useTranslation()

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

AccountPasswordForm.propTypes = {}

export default AccountPasswordForm
