import { Anchor, Box, Button, FormField, RadioButtonGroup, Text, TextArea, TextInput, ThemeContext } from 'grommet'
import { Trash } from 'grommet-icons'
import { arrayOf, bool, func, oneOf, shape, string } from 'prop-types'
import { useState } from 'react'
import { Trans, useTranslation } from 'next-i18next/pages'
import styled from 'styled-components'

import CollaboratorsSection from '../CollaboratorsSection'
import SectionLabel from '../SectionLabel'

const DESCRIPTION_LIMIT = 300

const formTheme = {
  formField: {
    border: { color: 'light-5', side: 'all' },
    label: { margin: { horizontal: 'none' } },
    round: '4px'
  },
  radioButton: {
    check: { color: { light: 'neutral-1' } },
    color: { light: 'neutral-1' }
  }
}

const DeleteButton = styled(Button)`
  color: ${props => props.theme.global.colors[props.theme.dark ? 'accent-4' : 'neutral-4']};
  font-size: 1rem;
  font-weight: normal;
  text-transform: uppercase;
`

const ActionButtons = styled(Box)`
  display: grid;
  gap: 20px;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 160px), 1fr));
`

const ActionButton = styled(Button)`
  border: 1px solid ${props => props.theme.global.colors[props.theme.dark ? 'accent-1' : 'neutral-1']};
  border-radius: 4px;
  font-size: 1rem;
  font-weight: normal;
  min-height: 40px;
  padding: 6px 12px;

  &:disabled {
    opacity: 0.4;
  }
`

const DoneButton = styled(ActionButton)`
  background: ${props => props.theme.global.colors[props.theme.dark ? 'accent-1' : 'neutral-1']};
  color: ${props => props.theme.global.colors[props.theme.dark ? 'black' : 'white']};
`

const UrlPreview = styled.code`
  font-family: monospace;
  overflow-wrap: anywhere;
`

function CollectionSettingsForm({
  collection,
  collectionUrl,
  collaborators,
  error,
  loading = false,
  onClose,
  onDelete,
  onRemoveCollaborator,
  onRoleChange,
  onSubmit
}) {
  const { t } = useTranslation('screens')
  const [name, setName] = useState(collection.display_name)
  const [description, setDescription] = useState(collection.description || '')
  const [isPrivate, setIsPrivate] = useState(collection.private)
  
  // panoptes uses the Ruby gem stringex which provides acts_as_url to build the collection slug.
  // There does not appear to be an actively maintained JavaScript equivalent, 
  // so the following is a best-effort approximation to convert the collection name into a URL-friendly slug.
  const nameSlug = name
    // Separate accents from letters so they can be removed below.
    .normalize('NFD')
    // Remove the separated accent marks.
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    // Match panoptes gem stringex's common ampersand conversion.
    .replace(/&/g, ' and ')
    // Join words around apostrophes, as in "it's" -> "its".
    .replace(/'/g, '')
    // Panoptes replaces slashes in collection names before generating the slug.
    .replace(/\//g, '-')
    // Replace remaining non-ASCII letters, punctuation, and spaces with hyphens.
    .replace(/[^a-z0-9-]+/g, '-')
    // Collapse consecutive hyphens.
    .replace(/-+/g, '-')
    // Remove leading and trailing hyphens.
    .replace(/^-|-$/g, '')
  const isSavedName = name === collection.display_name
  const previewSlug = nameSlug || collection.id
  const urlPreview = collectionUrl && (isSavedName
    ? collectionUrl
    : `${collectionUrl.slice(0, collectionUrl.lastIndexOf('/') + 1)}${previewSlug}`)

  function handleSubmit(event) {
    event.preventDefault()
    onSubmit?.({
      display_name: name,
      description,
      private: isPrivate
    })
  }

  function handleDescriptionKeyDown(event) {
    // Grommet's TextArea stops Escape from reaching the modal's layer.
    if (event.key === 'Escape') onClose()
  }

  const visibilityOptions = [
    {
      label: <Text>{t(`Collection.CollectionSettingsModal.private`)} - <Text size='small'>{t(`Collection.CollectionSettingsModal.privateHelp`)}</Text></Text>,
      value: 'private'
    },
    {
      label: <Text>{t(`Collection.CollectionSettingsModal.public`)} - <Text size='small'>{t(`Collection.CollectionSettingsModal.publicHelp`)}</Text></Text>,
      value: 'public'
    }
  ]

  return (
    <ThemeContext.Extend value={formTheme}>
      <Box as='form' flex={false} gap='small' onSubmit={handleSubmit}>
        <Box gap='xsmall'>
          <FormField
            htmlFor='collection-settings-name'
            label={(
              <SectionLabel>
                {t(`Collection.CollectionSettingsModal.name`)}
              </SectionLabel>
            )}
            margin='none'
            required
          >
            <TextInput
              disabled={loading}
              id='collection-settings-name'
              onChange={event => setName(event.target.value)}
              required
              value={name}
            />
          </FormField>
          <Text size='small'>{t(`Collection.CollectionSettingsModal.nameHelp`)}</Text>
          {urlPreview && (
            <Text size='small'>
              <Trans
                components={{
                  code: <UrlPreview />,
                  url: <Anchor href={collectionUrl} />
                }}
                i18nKey={`Collection.CollectionSettingsModal.${isSavedName ? 'url' : 'urlPreview'}`}
                ns='screens'
                values={{ urlPreview }}
              />
            </Text>
          )}
        </Box>

        <Box gap='xsmall'>
          <FormField
            htmlFor='collection-settings-description'
            label={(
              <>
                <SectionLabel>
                  {t(`Collection.CollectionSettingsModal.description`)}
                </SectionLabel>
                {' '}
                <Text
                  color={{ dark: 'neutral-6', light: 'dark-5' }}
                  margin={{ left: 'xsmall' }}
                  size='0.75rem'
                  weight={300}
                >
                  {t(`Collection.CollectionSettingsModal.optional`)}
                </Text>
              </>
            )}
            margin='none'
          >
            <TextArea
              disabled={loading}
              id='collection-settings-description'
              maxLength={DESCRIPTION_LIMIT}
              onChange={event => setDescription(event.target.value)}
              onKeyDown={handleDescriptionKeyDown}
              rows={4}
              value={description}
            />
          </FormField>
          <Text size='small'>
            {t(`Collection.CollectionSettingsModal.descriptionRemaining`, { count: Math.max(0, DESCRIPTION_LIMIT - description.length) })}
          </Text>
        </Box>

        <Box gap='xsmall'>
          <SectionLabel>
            {t(`Collection.CollectionSettingsModal.coverSubject`)}
          </SectionLabel>
          <Text size='small'>{t(`Collection.CollectionSettingsModal.coverDescription`)}</Text>
        </Box>

        <Box gap='xsmall'>
          <SectionLabel>
            {t(`Collection.CollectionSettingsModal.visibility`)}
          </SectionLabel>
          <RadioButtonGroup
            aria-label={t(`Collection.CollectionSettingsModal.visibility`)}
            disabled={loading}
            name='collection-settings-visibility'
            onChange={event => setIsPrivate(event.target.value === 'private')}
            options={visibilityOptions}
            value={isPrivate ? 'private' : 'public'}
          />
        </Box>

        <CollaboratorsSection
          collaborators={collaborators}
          onRemoveCollaborator={onRemoveCollaborator}
          onRoleChange={onRoleChange}
        />

        <DeleteButton
          alignSelf='start'
          disabled={!onDelete || loading}
          gap='10px'
          icon={<Trash aria-hidden='true' color='currentColor' size='16px' />}
          label={t(`Collection.CollectionSettingsModal.delete`)}
          onClick={onDelete}
          plain
          type='button'
        />
        {error && (
          <Text color='status-error' role='alert'>
            {t(`Collection.CollectionSettingsModal.${error}`)}
          </Text>
        )}
        <ActionButtons>
          <ActionButton disabled label={t(`Collection.CollectionSettingsModal.addCollaborator`)} />
          <DoneButton disabled={!onSubmit || loading} label={t(`Collection.CollectionSettingsModal.save`)} primary type='submit' />
        </ActionButtons>
      </Box>
    </ThemeContext.Extend>
  )
}

CollectionSettingsForm.propTypes = {
  collection: shape({
    description: string,
    display_name: string,
    private: bool
  }),
  collectionUrl: string,
  collaborators: arrayOf(shape({
    display_name: string,
    id: string,
    login: string,
    role: oneOf(['collaborator', 'contributor', 'viewer'])
  })),
  error: string,
  loading: bool,
  onClose: func,
  onDelete: func,
  onRemoveCollaborator: func,
  onRoleChange: func,
  onSubmit: func
}

export default CollectionSettingsForm
