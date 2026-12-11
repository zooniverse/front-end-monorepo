import { Box } from 'grommet'

import SelectedUserPill from './SelectedUserPill'

export default {
  title: 'Project App / Screens / Project Collection / CollectionSettingsModal / SelectedUserPill',
  component: SelectedUserPill,
  decorators: [(Story) => (
    <Box align='start' pad='medium' width={{ max: '400px' }}>
      <Story />
    </Box>
  )]
}

export const Default = {
  args: {
    user: { id: '1', login: 'birdlover', display_name: 'Bird Lover' }
  }
}

export const LongName = {
  args: {
    user: { id: '2', login: 'wildlifeobserver', display_name: 'Wildlife Observer and Photographer' }
  }
}
