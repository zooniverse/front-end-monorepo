import { Modal } from '@zooniverse/react-components'
import { bool, func, node } from 'prop-types'
import { useTranslation } from 'next-i18next/pages'

function CollectionSettingsModal({
  active = false,
  children,
  onClose
}) {
  const { t } = useTranslation('screens')
  const title = t('Collection.CollectionSettingsModal.title')

  return (
    <Modal
      active={active}
      closeFn={onClose}
      headingBackground='transparent'
      pad={{ 
        bottom: 'medium', 
        horizontal: 'small', 
        top: 'small'
      }}
      round='8px'
      title={title}
      titleColor={{ dark: 'neutral-6', light: 'black' }}
      width={{ width: '100%', max: '640px' }}
    >
      {active && children}
    </Modal>
  )
}

CollectionSettingsModal.propTypes = {
  active: bool,
  children: node,
  onClose: func
}

export default CollectionSettingsModal
