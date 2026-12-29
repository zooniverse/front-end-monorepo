import { observer } from 'mobx-react'

import { useStores } from '@hooks'
import NextButton from './NextButton'

function storeMapper(classifierStore) {
  const {
    subjects: {
      active: subject
    },
    workflowSteps: {
      active: step
    }
  } = classifierStore

  if (subject?.stepHistory) { // stepHistory is not ready when subject is loading
    const { next, hasNextStep, latest } = subject.stepHistory
    const annotations = latest?.annotations

    function onClick() {
      step.completeAndValidate(annotations)
      next()

      requestAnimationFrame(() => {
        const taskArea = document.querySelector('.classifier-task-area')
        // Keep focus if a task control inside the area already has it, e.g. an autoFocused text task.
        if (!taskArea?.contains(document.activeElement) || document.activeElement === taskArea) {
          taskArea?.focus()
        }
        if (taskArea?.getBoundingClientRect().top < 0) {
          taskArea.scrollIntoView({ block: 'start' })
        }
      })
    }

    return {
      hasNextStep,
      onClick
    }
  }

  return {}
}

function NextButtonConnector(props) {
  const { hasNextStep, onClick } = useStores(storeMapper)

  return hasNextStep ? <NextButton onClick={onClick} {...props} /> : null
}

export default observer(NextButtonConnector)
