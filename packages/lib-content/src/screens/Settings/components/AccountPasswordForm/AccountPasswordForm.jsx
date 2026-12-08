import { Box, Form } from 'grommet'
import { useTranslation } from 'react-i18next'

import BigLabel from '../BigLabel/BigLabel'

function AccountPasswordForm ({
  ...rest
}) {
  const { t } = useTranslation()
  
  return (
    <Form
      className='AccountPasswordForm'
      {...rest}
    >
      <BigLabel as="h2">
        {t('Settings.AccountSettings.changePassword.title')}
      </BigLabel>
    </Form>
  )
}

AccountPasswordForm.propTypes = {}

export default AccountPasswordForm
