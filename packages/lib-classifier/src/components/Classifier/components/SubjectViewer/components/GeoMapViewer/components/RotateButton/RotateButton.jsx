import { IconActionButton } from '@zooniverse/react-components'
import { RotateLeft, RotateRight } from 'grommet-icons'
import { func, oneOf } from 'prop-types'

import { useTranslation } from '@translations/i18n'

const ICONS = {
  left: RotateLeft,
  right: RotateRight
}

function RotateButton({ direction, onClick }) {
  const { t } = useTranslation('components')
  const label = t(`SubjectViewer.GeoMapViewer.RotateButton.${direction}`)
  const Icon = ICONS[direction]

  return (
    <IconActionButton
      a11yTitle={label}
      icon={<Icon size='18px' />}
      onClick={onClick}
      title={label}
    />
  )
}

RotateButton.propTypes = {
  direction: oneOf(['left', 'right']).isRequired,
  onClick: func.isRequired
}

export default RotateButton
