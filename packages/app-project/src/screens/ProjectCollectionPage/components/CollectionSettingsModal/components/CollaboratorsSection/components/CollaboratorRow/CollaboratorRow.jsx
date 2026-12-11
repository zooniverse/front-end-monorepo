import {
  Box,
  Menu,
  RadioButtonGroup,
  Text,
  ThemeContext,
  Tip
} from 'grommet'
import { More } from 'grommet-icons'
import { useTranslation } from 'next-i18next/pages'
import { bool, func, node, oneOf, shape, string } from 'prop-types'

const radioTheme = {
  radioButton: {
    check: { color: { light: 'neutral-1' } },
    color: { light: 'neutral-1' },
    gap: 'xsmall'
  }
}

function RoleTip({ children, description }) {
  return (
    <Tip
      content={<Text>{description}</Text>}
      dropProps={{
        align: { top: 'bottom' },
        background: 'dark-4',
        round: '5px',
        pad: '5px'
      }}
      plain
    >
      {children}
    </Tip>
  )
}

function CollaboratorRow({
  collaborator,
  disabled = false,
  onRemoveCollaborator,
  onRoleChange
}) {
  const { t } = useTranslation('screens')

  function handleRemove() {
    if (window.confirm(t('Collection.CollectionSettingsModal.confirmRemoveCollaborator'))) {
      onRemoveCollaborator?.(collaborator.id)
    }
  }

  const roleOptions = [
    {
      label: (
        <RoleTip description={t('Collection.roles.collaboratorDescription')}>
          <Text size='0.75rem'>{t('Collection.roles.collaborator')}</Text>
        </RoleTip>
      ),
      value: 'collaborator'
    },
    {
      label: (
        <RoleTip description={t('Collection.roles.contributorDescription')}>
          <Text size='0.75rem'>{t('Collection.roles.contributor')}</Text>
        </RoleTip>
      ),
      value: 'contributor'
    },
    {
      label: (
        <RoleTip description={t('Collection.roles.viewerDescription')}>
          <Text size='0.75rem'>{t('Collection.roles.viewer')}</Text>
        </RoleTip>
      ),
      value: 'viewer'
    }
  ]

  return (
    <Box
      align='center'
      as='li'
      direction='row'
      gap='small'
      fill='horizontal'
      justify='between'
      wrap
    >
      <Box align='start' basis='100px' direction='column' flex={{ grow: 1, shrink: 1 }} gap='xxsmall' justify='start'>
        <Text color={{ dark: 'white', light: 'black' }} size='0.75rem'>{collaborator.display_name}</Text>
        <Text color={{ dark: 'light-5', light: 'dark-4' }} size='0.75rem'>@{collaborator.login}</Text>
      </Box>
      <Box align='center' direction='row' flex={false} gap='15px' justify='end' wrap>
        <ThemeContext.Extend value={radioTheme}>
          <RadioButtonGroup
            aria-label={t('Collection.CollectionSettingsModal.rolesFor', { name: collaborator.display_name })}
            direction='row'
            gap='15px'
            disabled={disabled || !onRoleChange}
            name={`collection-settings-role-${collaborator.id}`}
            onChange={event => onRoleChange?.(collaborator.id, event.target.value)}
            options={roleOptions}
            value={collaborator.role}
          />
        </ThemeContext.Extend>
        <Menu
          a11yTitle={t('Collection.CollectionSettingsModal.collaboratorMenu', { name: collaborator.display_name })}
          disabled={disabled || !onRemoveCollaborator}
          icon={<More size='16px' />}
          margin='none'
          dropProps={{ align: { top: 'bottom', right: 'right' } }}
          items={[{
            label: t('Collection.CollectionSettingsModal.removeCollaborator'),
            onClick: handleRemove
          }]}
        />
      </Box>
    </Box>
  )
}

CollaboratorRow.propTypes = {
  collaborator: shape({
    display_name: string,
    id: string,
    login: string,
    role: oneOf(['collaborator', 'contributor', 'viewer'])
  }),
  disabled: bool,
  onRemoveCollaborator: func,
  onRoleChange: func
}

export default CollaboratorRow
