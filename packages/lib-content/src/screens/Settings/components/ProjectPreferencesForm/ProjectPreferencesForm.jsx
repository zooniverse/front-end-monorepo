import { useState } from 'react'
import { Box, Form } from 'grommet'
import styled from 'styled-components'
import { shape, string } from 'prop-types'

import Pagination from '../Pagination/Pagination'

import BigLabel from '../BigLabel/BigLabel'
import FormCheckboxField from '../FormCheckboxField/FormCheckboxField'
import FormStatusAndSubmitField from '../FormStatusAndSubmitField/FormStatusAndSubmitField'
import useUserData from '../../helpers/useUserData'
import updateUserData from '../../helpers/updateUserData'

import useProjectPreferences from '../../helpers/useProjectPreferences'
import useProjects from '../../helpers/useProjects'

const FormFieldsContainer = styled(Box)`
  gap: 1rem;

  input:user-invalid {
    border-color: ${props => props.theme.global.colors['neutral-4']};
  }
`

function ProjectPreferencesForm ({
  authUser,
  ...rest
}) {
  const [ page, setPage ] = useState(1)
  const pageSize = 20

  const {
    data,
    isLoading,
    error: loadError,
    isValidating
  } =  useProjectPreferences({ userId: authUser?.id, page, pageSize })

  const {
    projectPreferences = [],
    itemCount = 0,
    pageCount = 0,
  } = data || {}
  console.log('+++ projectPreferences', projectPreferences)

  const [ saveError, setSaveError ] = useState(null)  // If the save failed, this is the error object.
  // ⚠️ Note that saveError is NEVER cleared, because multiple save operations
  // can occur at the same time and we don't know which will finish first.

  // We're using VERY optimistic UI for handling checkbox input, i.e. when we
  // send updates to Panoptes, we don't wait for a reply, and we only flag a
  // status message if something goes wrong.  That that effect:
  // - updateUserData() doesn't use `await`, so the UI isn't blocked.
  // - updateUserData() uses a chained .catch() to handle errors.
  // - mutate() updates the LOCAL copy immediately.
  // - mutate() has revalidate=false to avoid unncessary syncing with Panoptes.
  async function onInputChange (e) {
    console.log('+++ onInputChange', e)

    /*
    TODO

    const value = e.target.checked
    const field = e.target.dataset.field

    await mutate(
      async (prevData) => {
        const nextData = structuredClone(prevData)

        // For some reason, nextData?.[field] isn't enabled at time of writing?? 🤨
        nextData && (nextData[field] = value)

        // Don't await.
        updateUserData({
          [field]: !!value
        }, authUser.id)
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
    */
  }

  function onPageChange (e) {
    console.log('+++ onPageChange', e)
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
      // {...rest}
    >
      <FormFieldsContainer>
        
        <ul>
          {projectPreferences?.map(pref => (
            <li key={pref.id}>
              {pref.id} - {pref.projectName}
            </li>
          ))}
        </ul>

        <p>
          Item Count: {itemCount}, Page Count: {pageCount}

        </p>

        <Pagination
          itemCount={itemCount}
          pageSize={pageSize}
          page={page}
          setPage={setPage}
        />

      </FormFieldsContainer>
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
