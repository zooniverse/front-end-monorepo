import { useContext } from 'react'
import PropTypes from 'prop-types'
import { DeleteButton, Mark } from '@plugins/drawingTools/components'

import useSVGContext from '@plugins/drawingTools/hooks/useSVGContext'
import { isInBounds } from '../../helpers/isInBounds.js'
/**
 * Render selectable, editable marks for the current drawing task.
 */
function DrawingToolMarks({
  activeMark = {
    id: '',
    setSubTaskVisibility: () => { }
  },
  disabled = false,
  frame = 0,
  marks = [],
  onDelete = () => true,
  onDeselectMark = () => true,
  onFinish = () => true,
  onMove = () => true,
  onSelectMark = () => true,
  pointerEvents = 'painted',
  played,
}) {
  const { canvas } = useSVGContext()

  return marks.map((mark, index) => {
    /*
    mark.tool: the tool definition (e.g. "small red Point")
    mark.videoTime: indicates when the mark was created. Only relevant to certain time-based tools, otherwise undefined.
     */

    const { tool, videoTime } = mark
    const MarkingComponent = mark.toolComponent
    const isActive = mark.id === activeMark?.id

    function deleteMark() {
      onDelete(mark)
    }

    function moveMark(_event, difference) {
      onMove(mark, difference)
    }

    function deselectMark(event) {
      if (event?.currentTarget && !isInBounds(event.currentTarget, canvas)) {
        deleteMark()
      } else {
        onDeselectMark(mark)
      }
    }

    function endMoveMark(event) {
      // A mark that is still being drawn (e.g. a polygon) must not finish drawing when its sides are clicked.
      if (isActive && !mark.finished) return
      if (event?.currentTarget && !isInBounds(event.currentTarget, canvas)) {
        deleteMark()
      } else {
        onFinish(event)
      }
    }

    function selectMark() {
      onSelectMark(mark)
    }

    if (videoTime !== undefined && played < videoTime) return null

    return (
      <g key={mark.id}>
        <Mark
          isActive={isActive}
          disabled={disabled}
          dragStart={selectMark}
          dragMove={moveMark}
          dragEnd={endMoveMark}
          frame={frame}
          label={`Mark ${index}`}
          mark={mark}
          onDelete={deleteMark}
          onSelect={selectMark}
          pointerEvents={isActive ? 'painted' : pointerEvents}
        >
          <MarkingComponent
            active={isActive}
            mark={mark}
            onFinish={onFinish}
            played={played}
          />
          {isActive && mark.tool.type !== 'freehandLine' && (
            <DeleteButton
              label={`Delete ${tool.type}`}
              mark={mark}
              onDelete={deleteMark}
              onDeselect={deselectMark}
            />
          )}
        </Mark>
      </g>
    )
  })
}

DrawingToolMarks.propTypes = {
  /** Current selected mark. */
  activeMark: PropTypes.shape({
    id: PropTypes.string,
    setSubTaskVisibility: PropTypes.func
  }),
  /** Frame index */
  frame: PropTypes.number,
  /** A list of marks for the current drawing task. */
  marks: PropTypes.array.isRequired,
  /** Callback after deleting a mark. */
  onDelete: PropTypes.func,
  /** Callback after deselecting a mark. */
  onDeselectMark: PropTypes.func,
  /** Callback after moving a mark. */
  onFinish: PropTypes.func,
  /** Callback while moving a mark. */
  onMove: PropTypes.func,
  /** Callback on selecting a mark. */
  onSelectMark: PropTypes.func,
  /** pointer-events style for each mark. */
  pointerEvents: PropTypes.oneOf(['all', 'none', 'painted']),
}

export default DrawingToolMarks
