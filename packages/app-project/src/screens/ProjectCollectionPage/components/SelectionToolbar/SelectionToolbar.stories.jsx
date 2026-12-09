import SelectionToolbar from './SelectionToolbar'

export default {
  title: 'Project App / Screens / Project Collection / SelectionToolbar',
  component: SelectionToolbar
}

export const Default = {
  args: { canEdit: true }
}

export const Selecting = {
  args: { canEdit: true, isSelecting: true }
}

export const SelectingWithSelection = {
  args: { canEdit: true, isSelecting: true, selectedCount: 3 }
}

export const SelectingAllSelected = {
  args: { allSelected: true, canEdit: true, isSelecting: true, selectedCount: 20 }
}

export const SelectingAsViewer = {
  args: { isSelecting: true, selectedCount: 1 }
}
