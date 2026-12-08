import RotateButton from './RotateButton'

export default {
  title: 'Subject Viewers / GeoMapViewer / RotateButton',
  component: RotateButton,
}

export const Left = {
  args: {
    direction: 'left',
    onClick: () => console.log('Rotate left button clicked')
  },
}

export const Right = {
  args: {
    direction: 'right',
    onClick: () => console.log('Rotate right button clicked')
  },
}
