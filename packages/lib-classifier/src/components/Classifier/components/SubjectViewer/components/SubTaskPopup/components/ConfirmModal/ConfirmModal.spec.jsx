import { fireEvent, render } from '@testing-library/react'
import { Grommet } from 'grommet'
import sinon from 'sinon'

import ConfirmModal from './ConfirmModal'

// Old enzyme tests are here for reference, but enzyme is no longer used in this library (Aug’ 25)

describe.skip('SubtTaskPopup > ConfirmModal', function () {})

// import { Button } from 'grommet'
// import sinon from 'sinon'

// import ConfirmModal from './ConfirmModal'
// import { PrimaryButton } from '@zooniverse/react-components'

// describe('ConfirmModal', function () {
//   it('should render without crashing', function () {
//     const wrapper = shallow(<ConfirmModal />)
//     expect(wrapper).to.be.ok()
//   })

//   it('should call onCloseConfirm on confirm modal "Keep working"', function () {
//     const onCloseConfirmSpy = sinon.spy()
//     const wrapper = shallow(<ConfirmModal onClose={onCloseConfirmSpy} />)
//     wrapper.find(Button).simulate('click')
//     expect(onCloseConfirmSpy).to.have.been.calledOnce()
//   })

//   it('should call deleteMark on confirm modal "Close without saving"', function () {
//     const deleteMarkSpy = sinon.spy()
//     const wrapper = shallow(<ConfirmModal onDelete={deleteMarkSpy} />)
//     wrapper.find(PrimaryButton).simulate('click')
//     expect(deleteMarkSpy).to.have.been.calledOnce()
//   })
// })

describe('SubTaskPopup > ConfirmModal Esc key', function () {
  it('should call onClose() when the Esc key is pressed', function () {
    const onCloseSpy = sinon.spy()
    render(
      <Grommet>
        <ConfirmModal onClose={onCloseSpy} />
      </Grommet>
    )

    fireEvent.keyDown(document.body, { key: 'Escape', keyCode: 27 })
    expect(onCloseSpy).to.have.been.calledOnce
  })
})
