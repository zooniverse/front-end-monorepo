import { Provider } from 'mobx-react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import sinon from 'sinon'
import zooTheme from '@zooniverse/grommet-theme'
import { Grommet } from 'grommet'

import mockStore from '@test/mockStore'
import mockWorkflow from '../../mocks/mockWorkflow.js'
import DoneAndTalkButtonConnector from './DoneAndTalkButtonConnector'

describe('Components > DoneAndTalkButtonConnector', function () {
  const classifierStore = mockStore({ workflow: mockWorkflow })
  const classification = classifierStore.classifications.active
  const subject = classifierStore.subjects.active
  const step = classifierStore.workflowSteps.active
  const annotations = step.tasks.map(task => classification.annotation(task))
  let openWindowStub

  describe('on click', function () {
    before(async function () {
      openWindowStub = sinon.stub(window, 'open')
      render(
        <Grommet theme={zooTheme}>
          <Provider classifierStore={classifierStore}>
            <DoneAndTalkButtonConnector />
          </Provider>
        </Grommet>
      )
      const user = userEvent.setup()
      const button = screen.getByRole('button', {
        name: 'Done & Talk in a new tab'
      })
      await user.click(button)
    })

    after(function () {
      openWindowStub.restore()
    })

    it('should create a default annotation for each task if there is not an annotation for that task', function () {
      annotations.forEach((annotation, index) => {
        const task = step.tasks[index]
        const { task: taskKey, value } = task.defaultAnnotation()
        expect(annotation.task).to.equal(taskKey)
        expect(annotation.value).to.deep.equal(value)
      })
    })

    it('should complete the classification', function () {
      expect(classification.completed).to.equal(true)
    })

    it('should open Talk in the named tab', function () {
      expect(openWindowStub.calledOnce).to.equal(true)
      expect(openWindowStub.firstCall.args[1]).to.equal('zoo-talk')
      expect(openWindowStub.firstCall.args).to.have.length(2)
    })
  })
})
