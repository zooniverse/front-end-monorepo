import { Provider } from 'mobx-react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import zooTheme from '@zooniverse/grommet-theme'
import { Grommet } from 'grommet'

import mockStore from '@test/mockStore'
import mockWorkflow from '../../mocks/mockWorkflow.js'

import NextButtonConnector from './NextButtonConnector'

describe('Components > NextButtonConnector', function () {
  const classifierStore = mockStore({ workflow: mockWorkflow })
  // Select the first choice in a single answer question
  classifierStore.classifications.active.annotation({ taskKey: 'T0' }).update(0)

  describe('when there is a next step available in a workflow', function () {
    it('should be visible', function () {
      render(
        <Grommet theme={zooTheme}>
          <Provider classifierStore={classifierStore}>
            <NextButtonConnector />
          </Provider>
        </Grommet>
      )
      expect(
        screen.getByRole('button', { name: 'Next' })
      ).to.exist
    })
  })

  describe('on click', function () {
    before(async function () {
      render(
        <Grommet theme={zooTheme}>
          <Provider classifierStore={classifierStore}>
            <NextButtonConnector />
          </Provider>
        </Grommet>
      )
      const user = userEvent.setup()
      const button = screen.getByRole('button', {
        name: 'Next'
      })
      await user.click(button)
    })

    it('should create a default annotation for each new task if there is not an annotation for that task', function () {
      const step = classifierStore.workflowSteps.active
      const classification = classifierStore.classifications.active
      step.tasks.forEach(task => {
        const { task: taskKey, value } = task.defaultAnnotation()
        const annotation = classification.annotation(task)
        expect(annotation.task).to.equal(taskKey)
        expect(annotation.value).to.deep.equal(value)
      })
    })

    it('should select the next step', function () {
      const step = classifierStore.workflowSteps.active
      expect(step.stepKey).to.equal('P1')
    })

    it('should complete the previous step tasks', function () {
      const firstStep = classifierStore.workflowSteps.steps.get('P0')
      const { annotations } = classifierStore.subjects.active.stepHistory
      expect(firstStep.isComplete(annotations)).to.equal(true)
    })
  })

  describe('focus after click', function () {
    it('should not move focus from a control in the task area to the task area itself', async function () {
      const store = mockStore({ workflow: mockWorkflow })
      store.classifications.active.annotation({ taskKey: 'T0' }).update(0)
      render(
        <Grommet theme={zooTheme}>
          <Provider classifierStore={store}>
            <div className='classifier-task-area' data-testid='task-area' tabIndex={-1}>
              <NextButtonConnector />
            </div>
          </Provider>
        </Grommet>
      )
      const user = userEvent.setup()
      await user.click(screen.getByRole('button', { name: 'Next' }))
      await new Promise(resolve => requestAnimationFrame(resolve))
      expect(document.activeElement).to.not.equal(screen.getByTestId('task-area'))
    })
  })
})
