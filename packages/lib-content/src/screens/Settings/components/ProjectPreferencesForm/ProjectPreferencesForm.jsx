import { useState } from 'react'
import { Box, CheckBox, Form, Text } from 'grommet'
import styled from 'styled-components'
import { shape, string } from 'prop-types'
import { useTranslation } from 'react-i18next'

import BigLabel from '../BigLabel/BigLabel'
import FormStatusAndSubmitField from '../FormStatusAndSubmitField/FormStatusAndSubmitField'
import LoadingPlaceholder from '../LoadingPlaceholder/LoadingPlaceholder'
import Pagination from '../Pagination/Pagination'

import useProjectPreferences from '../../helpers/useProjectPreferences'
import updateProjectPreference from '../../helpers/updateProjectPreference'

const FormFieldsContainer = styled(Box)`
  gap: 1rem;

  input:user-invalid {
    border-color: ${props => props.theme.global.colors['neutral-4']};
  }
`

// StyledContainer is required for the LoadingPlaceholder to function properly.
const StyledContainer = styled(Box)`
  position: relative;
`

const StyledList = styled(Box)`
  list-style: none;
  margin: 0;
  padding: 0;

  li {
    margin: 0;
    padding: 0.25rem 0;
  }
`

function ProjectPreferencesForm ({
  authUser,
  ...rest
}) {
  const { t } = useTranslation()
  const [ page, setPage ] = useState(1)
  const pageSize = 20

  const {
    data,
    isLoading,
    error: loadError,
    isValidating,
    mutate,
  } =  useProjectPreferences({ userId: authUser?.id, page, pageSize })

  const {
    projectPreferences = [],
    itemCount = 0,
  } = data || {}

  const [ saveError, setSaveError ] = useState(null)  // If the save failed, this is the error object.
  // ⚠️ Note that saveError is NEVER cleared, because multiple save operations
  // can occur at the same time and we don't know which will finish first.

  // We're using VERY optimistic UI for handling checkbox input, i.e. when we
  // send updates to Panoptes, we don't wait for a reply, and we only flag a
  // status message if something goes wrong.  That that effect:
  // - updateProjectPreference() doesn't use `await`, so the UI isn't blocked.
  // - updateProjectPreferenceData() uses a chained .catch() to handle errors.
  // - mutate() updates the LOCAL copy immediately.
  // - mutate() has revalidate=false to avoid unncessary syncing with Panoptes.
  async function onInputChange (e) {
    const value = !!e.target.checked
    const field = e.target.dataset.field
    const projectPreferenceId = e.target.dataset.id
    const projectPreferenceIndex = e.target.dataset.index // This is just a convenience variable.

    await mutate(
      async (prevData) => {
        const nextData = structuredClone(prevData)
        
        // ⚠️ For some reason ?. doesn't work here as of time of writing, so
        // this has no safety checks.
        nextData.projectPreferences[projectPreferenceIndex].email_communication = value

        // Don't await.
        updateProjectPreference({
          [field]: !!value
        }, projectPreferenceId)
        .catch(err => {
          console.error(err)
          setSaveError(err?.response?.body || err)

          mutate() // mutate() with no arguments revalidates and restores the UI to match the server state.
        })

        return nextData
      }
    , {
      revalidate: false
    })
  }

  // "Is ready" means we have sufficient data to show the form input. We don't
  // check for isValidating, because that that would make the form input
  // disappear every time we validate.
  const isReady = !isLoading && !loadError

  // If a FETCH operation is ongoing, show the Loader. That's all.
  const isBusy = isLoading || isValidating
  const disableInput = isBusy || !projectPreferences

  const loadErrorMessage = loadError?.toString() || (loadError && 'Unknown error')
  const saveErrorMessage = saveError?.errors?.[0]?.message || saveError?.toString() || (saveError && 'Unknown error')
  const statusType =
    (loadError || saveError) ? 'error'
    : ''
  const statusMessage =
    loadError ? loadErrorMessage
    : saveError ? saveErrorMessage
    : ''
  
  return (
    <Form
      className='ProjectPreferencesForm'
      {...rest}
    >
      <BigLabel as="h2">
        {t(`Settings.EmailSettings.projectPreferences.title`)}
      </BigLabel>

      <FormFieldsContainer>
        <StyledContainer>
          {isBusy && <LoadingPlaceholder />}
          <StyledList as='ul'>
            {projectPreferences?.map((pref, index) => (
              <Box
                as='li'
                key={pref.id}
              >
                <CheckBox
                  checked={!!pref.email_communication}
                  data-field='email_communication'
                  data-id={pref.id}
                  data-index={index}
                  disabled={disableInput}
                  label={
                    <Text size="1rem">
                      {pref.projectName}
                    </Text>
                  }
                  onChange={onInputChange}
                />
              </Box>
            ))}
          </StyledList>
        </StyledContainer>

        <Pagination
          itemCount={itemCount}
          pageSize={pageSize}
          page={page}
          setPage={setPage}
        />

      </FormFieldsContainer>

      <FormStatusAndSubmitField
        showLoader={isBusy}
        showSubmit={false}
        statusMessage={statusMessage}
        statusType={statusType}
      />
    </Form>
  )
}

ProjectPreferencesForm.propTypes = {
  authUser: shape({
    id: string,
    login: string
  }).isRequired,
}

export default ProjectPreferencesForm
