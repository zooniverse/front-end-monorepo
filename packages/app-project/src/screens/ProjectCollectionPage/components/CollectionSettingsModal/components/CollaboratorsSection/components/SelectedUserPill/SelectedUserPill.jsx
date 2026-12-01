import { Box, Button, Text } from 'grommet'
import { FormClose } from 'grommet-icons'
import { func, shape, string } from 'prop-types'
import { useTranslation } from 'next-i18next/pages'

const DEFAULT_HANDLER = () => true

function SelectedUserPill({ onRemove = DEFAULT_HANDLER, user }) {
  const { t } = useTranslation('screens')

  return (
    <Box
      align='center'
      background={{ dark: 'dark-3', light: 'neutral-6' }}
      border={{ color: 'light-5', size: '0.5px' }}
      direction='row'
      elevation='xsmall'
      flex={false}
      gap='10px'
      pad={{ horizontal: '12px', vertical: '3px' }}
      round='16px'
    >
      <Text color={{ dark: 'white', light: 'black' }} size='small'>
        @{user.login}: {user.display_name}
      </Text>
      <Box align='center' height='24px' justify='center' width='24px'>
        <Button
          a11yTitle={t('Collection.CollectionSettingsModal.removeSelectedCollaborator', { name: user.login })}
          icon={<FormClose color='currentColor' size='1rem' />}
          onClick={() => onRemove(user.id)}
          plain
          type='button'
        />
      </Box>
    </Box>
  )
}

SelectedUserPill.propTypes = {
  onRemove: func,
  user: shape({
    display_name: string,
    id: string,
    login: string
  })
}

export default SelectedUserPill
