// Old enzyme tests are here for reference, but enzyme is no longer used in this library (Aug’ 25)

import { fireEvent, render } from '@testing-library/react'
import sinon from 'sinon'
import { Grommet } from 'grommet'
import zooTheme from '@zooniverse/grommet-theme'
import { PolygonTool } from '@plugins/drawingTools/models/tools'
import SVGContext from '@plugins/drawingTools/shared/SVGContext'
import DrawingToolMarks from './DrawingToolMarks'

describe('Components > DrawingToolMarks > unfinished polygon', function () {
  it('should keep drawing when a side of the polygon is clicked', function () {
    const polygonTool = PolygonTool.create({ type: 'polygon', help: '', label: 'Polygon' })
    const mark = polygonTool.createMark({ id: 'polygon1' })
    mark.initialPosition({ x: 10, y: 10 })
    mark.appendPath({ x: 100, y: 10 })
    const onFinish = sinon.stub()
    const onDelete = sinon.stub()
    const canvas = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    const originalSetPointerCapture = Element.prototype.setPointerCapture
    Element.prototype.setPointerCapture = () => {}
    try {
      const { container } = render(
        <Grommet theme={zooTheme}>
          <SVGContext.Provider value={{ canvas }}>
            <svg>
              <DrawingToolMarks
                activeMark={mark}
                marks={[mark]}
                onDelete={onDelete}
                onFinish={onFinish}
              />
            </svg>
          </SVGContext.Provider>
        </Grommet>
      )
      const side = container.querySelector('g.drawingMark polyline')
      fireEvent.pointerDown(side, { pointerId: 1 })
      fireEvent.pointerUp(side, { pointerId: 1 })
      expect(onFinish.callCount).to.equal(0)
      expect(onDelete.callCount).to.equal(0)
    } finally {
      Element.prototype.setPointerCapture = originalSetPointerCapture
    }
  })

  it('should close the polygon when the first drag handle is clicked', function () {
    const polygonTool = PolygonTool.create({ type: 'polygon', help: '', label: 'Polygon' })
    const mark = polygonTool.createMark({ id: 'polygon1' })
    mark.initialPosition({ x: 10, y: 10 })
    mark.appendPath({ x: 100, y: 10 })
    mark.appendPath({ x: 100, y: 100 })
    const onFinish = sinon.stub()
    const onDelete = sinon.stub()
    const canvas = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    const originalSetPointerCapture = Element.prototype.setPointerCapture
    Element.prototype.setPointerCapture = () => {}
    try {
      const { container } = render(
        <Grommet theme={zooTheme}>
          <SVGContext.Provider value={{ canvas }}>
            <svg>
              <DrawingToolMarks
                activeMark={mark}
                marks={[mark]}
                onDelete={onDelete}
                onFinish={onFinish}
              />
            </svg>
          </SVGContext.Provider>
        </Grommet>
      )
      const firstHandle = container.querySelector('g.drawingMark circle')
      fireEvent.pointerDown(firstHandle, { pointerId: 1 })
      fireEvent.pointerUp(firstHandle, { pointerId: 1 })
      expect(mark.finished).to.equal(true)
      expect(onFinish.callCount).to.equal(1)
      expect(onDelete.callCount).to.equal(0)
    } finally {
      Element.prototype.setPointerCapture = originalSetPointerCapture
    }
  })
})

describe.skip('Components > DrawingToolMarks', function () {})

// import sinon from 'sinon'
// import { Grommet } from 'grommet'
// import zooTheme from '@zooniverse/grommet-theme'

// import { PointTool, LineTool } from '@plugins/drawingTools/models/tools'
// import { Mark } from '@plugins/drawingTools/components'
// import SVGContext from '@plugins/drawingTools/shared/SVGContext'
// import DrawingToolMarks from './DrawingToolMarks'

// describe('Components > DrawingToolMarks', function () {
//   let mockContext
//   let canvas
//   let line
//   let point
//   let marks

//   beforeEach(function () {
//     canvas = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
//     const svgBounds = {
//       left: 0,
//       top: 0,
//       right: 2000,
//       bottom: 1000,
//       width: 2000,
//       height: 1000
//     }
//     sinon.stub(canvas, 'getBoundingClientRect').callsFake(() => svgBounds)
//     const lineTool = LineTool.create({
//       help: '',
//       label: 'Draw a line',
//       type: 'line'
//     })
//     const pointTool = PointTool.create({
//       help: '',
//       label: 'Points!',
//       type: 'point'
//     })
//     line = lineTool.createMark({ id: 'line1' })
//     point = pointTool.createMark({ id: 'point1' })
//     marks = [line, point]
//     mockContext = { canvas }
//   })

//   it('should render without crashing', function () {
//     const wrapper = shallow(<DrawingToolMarks marks={marks} />)
//     expect(wrapper).to.be.ok()
//   })

//   it('should render a line', function () {
//     const wrapper = shallow(<DrawingToolMarks marks={marks} />)
//     const Line = line.toolComponent
//     expect(wrapper.find(Line).prop('mark')).to.equal(line)
//   })

//   it('should render a point', function () {
//     const wrapper = shallow(<DrawingToolMarks marks={marks} />)
//     const Point = point.toolComponent
//     expect(wrapper.find(Point).prop('mark')).to.equal(point)
//   })

//   describe('with an active mark', function () {
//     it('should show that mark as active', function () {
//       const wrapper = shallow(
//         <DrawingToolMarks activeMark={{ id: 'point1' }} marks={marks} />
//       )
//       const Point = point.toolComponent
//       expect(wrapper.find(Point).prop('active')).to.be.true()
//     })

//     it('should render a delete button', function () {
//       const wrapper = shallow(
//         <DrawingToolMarks activeMark={{ id: 'point1' }} marks={marks} />
//       )
//       expect(wrapper.find({ label: 'Delete point' }).prop('mark')).to.equal(
//         point
//       )
//     })
//   })

//   describe('when a mark is moved to a new position', function () {
//     let dragEnd
//     let onDeselectMark
//     let onDelete
//     let onFinish

//     beforeEach(function () {
//       const point = marks[1]
//       onDeselectMark = sinon.stub()
//       onDelete = sinon.stub()
//       onFinish = sinon.stub()
//       const wrapper = mount(
//         <Grommet theme={zooTheme}>
//           <SVGContext.Provider value={mockContext}>
//             <svg>
//               <DrawingToolMarks
//                 onDelete={onDelete}
//                 onDeselectMark={onDeselectMark}
//                 onFinish={onFinish}
//                 marks={marks}
//               />
//             </svg>
//           </SVGContext.Provider>
//         </Grommet>
//       )
//       dragEnd = wrapper.find(Mark).at(1).prop('dragEnd')
//     })

//     afterEach(function () {
//       onFinish.resetHistory()
//     })

//     describe('when the mark is inside the SVG element', function () {
//       it('should call onFinish, not onDelete', function () {
//         const mockBounds = {
//           left: 0,
//           top: 0,
//           right: 100,
//           bottom: 100,
//           width: 100,
//           height: 100
//         }
//         const currentTarget = {
//           getBoundingClientRect: () => mockBounds
//         }
//         const fakeEvent = { currentTarget }
//         dragEnd(fakeEvent)
//         const { tool } = marks[1]
//         expect(tool.marks.size).to.equal(1)
//         expect(onFinish).to.have.been.calledOnce()
//         expect(onDelete).to.not.have.been.called()
//       })
//     })

//     describe('when the mark overlaps the SVG element', function () {
//       it('should call onFinish, not onDelete', function () {
//         const mockBounds = {
//           left: 1990,
//           top: 20,
//           right: 2090,
//           bottom: 120,
//           width: 100,
//           height: 100
//         }
//         const currentTarget = {
//           getBoundingClientRect: () => mockBounds
//         }
//         const fakeEvent = { currentTarget }
//         dragEnd(fakeEvent)
//         const { tool } = marks[1]
//         expect(tool.marks.size).to.equal(1)
//         expect(onFinish).to.have.been.calledOnce()
//         expect(onDelete).to.not.have.been.called()
//       })
//     })

//     describe('when the mark is outside the SVG element', function () {
//       it('should delete the mark', function () {
//         const mockBounds = {
//           left: 2090,
//           top: 20,
//           right: 2190,
//           bottom: 120,
//           width: 100,
//           height: 100
//         }
//         const currentTarget = {
//           getBoundingClientRect: () => mockBounds
//         }
//         const fakeEvent = { currentTarget }
//         dragEnd(fakeEvent)
//         const { tool } = marks[1]
//         expect(onDelete).to.have.been.calledOnce()
//         expect(tool.marks).to.be.empty()
//       })
//     })
//   })
// })
