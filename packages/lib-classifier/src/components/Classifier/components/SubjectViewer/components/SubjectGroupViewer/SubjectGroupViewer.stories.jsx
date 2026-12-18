import { Box } from 'grommet'
import { Provider } from 'mobx-react'
import { Factory } from 'rosie'

import { useKeyZoom } from '@hooks'
import mockStore from '@test/mockStore'
import SubjectGroupViewer from './SubjectGroupViewerContainer'
import {
  AnnotateButton,
  MoveButton,
  ResetButton,
  RotateButton,
  ZoomInButton,
  ZoomOutButton
} from '../../../ImageToolbar/components'
import readme from './README.md'

const subject = Factory.build('subject', {
  locations: [
    { 'image/jpeg': 'https://panoptes-uploads.zooniverse.org/production/subject_location/11f98201-1c3f-44d5-965b-e00373daeb18.jpeg' },
    { 'image/jpeg': 'https://panoptes-uploads.zooniverse.org/production/subject_location/11f98201-1c3f-44d5-965b-e00373daeb18.jpeg' },
    { 'image/jpeg': 'https://panoptes-uploads.zooniverse.org/production/subject_location/11f98201-1c3f-44d5-965b-e00373daeb18.jpeg' },
    { 'image/jpeg': 'https://panoptes-uploads.zooniverse.org/production/subject_location/11f98201-1c3f-44d5-965b-e00373daeb18.jpeg' },
    { 'image/jpeg': 'https://panoptes-uploads.zooniverse.org/production/subject_location/11f98201-1c3f-44d5-965b-e00373daeb18.jpeg' },
    { 'image/jpeg': 'https://panoptes-uploads.zooniverse.org/production/subject_location/11f98201-1c3f-44d5-965b-e00373daeb18.jpeg' }
  ]
})

const workflow = Factory.build('workflow', {
  configuration: {
    subject_viewer: 'subjectGroup',
    cell_width: 300,
    cell_height: 200,
    cell_style: {
      stroke: '#fff',
      strokeWidth: '4',
      fill: '#000'
    },
    grid_columns: 3,
    grid_rows: 2
  }
})

const store = mockStore({ subject, workflow })

const uploads = 'https://panoptes-uploads.zooniverse.org/subject_location'
const multiImageSubject = Factory.build('subject', {
  locations: [
    { 'image/jpeg': `${uploads}/3e82ad1c-8355-471b-b29b-8673856422b8.jpeg` },
    { 'image/jpeg': `${uploads}/17e0d508-6a7e-467b-ab3c-170d314fcff2.jpeg` },
    { 'image/jpeg': `${uploads}/34e27444-c157-4549-8384-f0dac4da91c9.jpeg` },
    { 'image/jpeg': `${uploads}/e64e2585-1b32-48d8-b09d-518be03587d1.jpeg` },
    { 'image/jpeg': `${uploads}/fc93fbd8-1196-4eac-bd19-081ccec4e6af.jpeg` },
    { 'image/jpeg': `${uploads}/188dbb3f-56c1-4702-9c29-c9411cd29f37.jpeg` }
  ],
  metadata: {
    '#group_subject_ids': '112440393-112440394-112440395',
    '#subject_group_id': true
  }
})

const multiImageStore = mockStore({ subject: multiImageSubject, workflow })

function ViewerContext({ children }) {
  return (
    <Provider classifierStore={store}>
      {children}
    </Provider>
  )
}

export default {
  title: 'Subject Viewers / SubjectGroupViewer',
  component: SubjectGroupViewer,
  parameters: {
    docs: {
      description: {
        component: readme
      }
    }
  }
}

export const Default = () => {
  return (
    <ViewerContext>
      <Box height='medium' width='large'>
        <SubjectGroupViewer subject={store.subjects.active} />
      </Box>
    </ViewerContext>
  )
}

export const MultiImageSubjects = () => {
  return (
    <Provider classifierStore={multiImageStore}>
      <Box height='medium' width='large'>
        <SubjectGroupViewer subject={multiImageStore.subjects.active} />
      </Box>
    </Provider>
  )
}

function Toolbar({ children, ...props }) {
  const { onKeyZoom } = useKeyZoom()
  return (
    <Box onKeyDown={onKeyZoom} {...props}>
      {children}
    </Box>
  )
}

export const WithZoomControls = () => {
  return (
    <ViewerContext>
      <Toolbar direction='row' height='4rem'>
        <AnnotateButton />
        <MoveButton />
        <ZoomInButton />
        <ZoomOutButton />
        <RotateButton />
        <ResetButton />
      </Toolbar>
      <Box height='medium' width='large'>
        <SubjectGroupViewer subject={store.subjects.active} />
      </Box>
    </ViewerContext>
  )
}
