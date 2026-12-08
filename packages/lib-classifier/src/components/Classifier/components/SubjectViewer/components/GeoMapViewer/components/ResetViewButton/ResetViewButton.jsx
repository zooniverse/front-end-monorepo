import { IconActionButton } from '@zooniverse/react-components'
import { Revert } from 'grommet-icons'
import { func } from 'prop-types'

import { useTranslation } from '@translations/i18n'

function ResetViewButton({ onClick }) {
  const { t } = useTranslation('components')
  const label = t('ImageToolbar.ResetButton.ariaLabel')

  return (
    <IconActionButton
      a11yTitle={label}
      icon={<Revert size='18px' />}
      onClick={onClick}
      title={label}
    />
  )
}

ResetViewButton.propTypes = {
  onClick: func.isRequired
}

export default ResetViewButton
