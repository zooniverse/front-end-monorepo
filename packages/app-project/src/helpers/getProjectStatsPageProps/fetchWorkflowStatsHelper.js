import { panoptes } from '@zooniverse/panoptes-js'

import getServerSideAPIHost, { getServerSideERASHost } from '@helpers/getServerSideAPIHost'
import logToSentry from '@helpers/logger/logToSentry.js'
import { fetchDisplayNames } from '../fetchWorkflowsHelper/fetchWorkflowsHelper'

/**
 * Similar to fetchWorkflowsHelper, but paired down to only data necessary for
 * this page along with a few extra stats properties per workflow resource.
 */

async function fetchWorkflowData(workflowIDs, env) {
  const { headers, host } = getServerSideAPIHost(env)
  let workflowsAccumulator = []

  async function getWorkflows(page = 1) {
    try {
      const query = {
        env,
        fields:
          'classifications_count,completeness,configuration,display_name,grouped,prioritized,retirement,retired_set_member_subjects_count,subjects_count',
        id: workflowIDs.join(','),
        page
      }
      const response = await panoptes.get('/workflows', query, { ...headers }, host)

      const { meta, workflows } = response?.body || {}

      if (workflows?.length) {
        workflowsAccumulator = workflowsAccumulator.concat(workflows)
      }

      if (meta?.workflows?.next_page) {
        return getWorkflows(meta.workflows.next_page)
      }

      return workflowsAccumulator
    } catch (error) {
      logToSentry(error)
      throw error
    }
  }

  await getWorkflows(1)
  return workflowsAccumulator
}

function statsHost(env) {
  const { host } = getServerSideERASHost(env)
  if (host) return host

  switch (env) {
    case 'production':
      return 'https://eras.zooniverse.org'
    default:
      return 'https://eras-staging.zooniverse.org'
  }
}

/* Last day of stats to include, as YYYY-MM-DD (UTC). Today's bucket is still accumulating. */
export function getStatsEndDate(today = new Date()) {
  const yesterdayUTC = new Date(
    Date.UTC(
      today.getUTCFullYear(),
      today.getUTCMonth(),
      today.getUTCDate() - 1
    )
  )
  return yesterdayUTC.toISOString().substring(0, 10)
}

/* Theoretically ERAS stats data can be fetched for more than one workflow at a time, but
the response combines count all together per day, and we need separation to calc ETC per workflow */
async function fetchWorkflowClassificationStats(workflowID, env) {
  const host = statsHost(env)

  const today = new Date()
  const endDate = getStatsEndDate(today)

  // Get date of two weeks ago (always UTC)
  const twoWeeksAgoUTC = new Date(
    Date.UTC(
      today.getUTCFullYear(),
      today.getUTCMonth(),
      today.getUTCDate() - 14
    )
  )
  const startDate = twoWeeksAgoUTC.toISOString().substring(0, 10)

  try {
    const { headers } = getServerSideERASHost(env)
    const statsResponse = await fetch(
      `${host}/classifications?period=day&workflow_id=${workflowID}&start_date=${startDate}&end_date=${endDate}`,
      { headers }
    )
    const data = await statsResponse.json()
    return data
  } catch (error) {
    console.log(error)
    return null
  }
}

/*
 * ERAS only returns days that have classifications, so count every day from the first
 * day with stats through endDate (inclusive), including days with no classifications.
 */
function countStatsDays(erasData, endDate) {
  const periods = erasData.data
    .map(day => Date.parse(day.period))
    .filter(Number.isFinite)
  if (periods.length === 0) return 0

  const first = new Date(Math.min(...periods))
  const firstDayUTC = Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), first.getUTCDate())
  const lastDayUTC = Date.parse(endDate) // 'YYYY-MM-DD' is parsed as UTC
  const days = Math.round((lastDayUTC - firstDayUTC) / 86400000) + 1

  return Math.max(erasData.data.length, days)
}

/**
 * Calculating estimated time to completion (ETC). See original PFE file https://github.com/zooniverse/Panoptes-Front-End/blob/ed9c64d698e0f846bd3b998383dbe785f6247594/app/pages/project/stats/stats.jsx#L231
 * Returns estimate number of days based on ERAS query excluding the current day because it's not over yet.
 */
export function calcDaysToCompletion(erasData, workflow, endDate) {
  if (workflow.completeness === 1) return null

  let numDays = undefined

  // This is the number of subjects in the subject set(s) attached to the workflow
  // multiplied by the number of classifications required to retire a subject
  const totalCount = workflow.subjects_count * workflow.retirement.options.count

  const dataLength = countStatsDays(erasData, endDate) // number of days the workflow has stats for, including days with none

  if (dataLength > 0) {
    // Estimate number of days needed to achieve the classification counts to retire remaining subjects
    numDays = Math.max(
      0,
      Math.ceil((dataLength * (totalCount - workflow.classifications_count)) / erasData.total_count)
    )
  }

  return numDays
}

function calcCompleteness(workflow) {
  if (workflow.completeness === 1) return 1

  let completeness = workflow.completeness // the value returned from panoptes API

  const totalCount = workflow.subjects_count * workflow.retirement.options.count

  // This config prop only applies to stats page UI. Configuring stats_completion_type in
  // the project builder as "Completeness statistic" does not recalc workflow.completeness on the backend.
  // The default stats_completeness_type is by retirement count, so we have to override here.
  if (workflow.configuration.stats_completeness_type === 'classification') {
    completeness = workflow.classifications_count / totalCount
  }

  return completeness
}

async function fetchWorkflowStatsHelper(language = 'en', workflowIDs, env, workflowOrder) {
  // Fetch workflow data from Panoptes API
  const workflows = await fetchWorkflowData(workflowIDs, env)

  // Workflows can be hidden via "show on stats page" checkbox in the project builder
  const filteredWorkflows = workflows.filter(
    workflow => workflow.configuration?.stats_hidden !== true
  )

  // Get the display names of each workflow for the UI depending on locale
  const displayNames = await fetchDisplayNames(language, workflowIDs, env)
  const awaitWorkflows = filteredWorkflows.map(workflow => {
    const displayName = displayNames[workflow.id] || workflow.display_name
    const workflowWithName = {
      ...workflow,
      displayName
    }
    return workflowWithName
  })
  const workflowStatuses = await Promise.allSettled(awaitWorkflows)
  const workflowsWithDisplayNames = workflowStatuses.map(
    promiseResult => promiseResult.value || promiseResult.reason
  )

  // Get the estimated time to completion per workflow and attach it the workflow object
  // maybe could combine with Promise.allSettled above
  const awaitedWorkflows = workflowsWithDisplayNames.map(async workflow => {
    const workflowERASData = await fetchWorkflowClassificationStats(workflow.id, env)

    if (workflowERASData?.data) {
      const workflowETC = calcDaysToCompletion(workflowERASData, workflow, getStatsEndDate()) ?? null
      const workflowCompleteness = calcCompleteness(workflow)
      const workflowWithETC = {
        ...workflow,
        completeness: workflowCompleteness,
        etc: workflowETC
      }
      return workflowWithETC
    }
    return workflow
  })

  const workflowPromiseStatuses = await Promise.allSettled(awaitedWorkflows)
  const workflowsWithETC = workflowPromiseStatuses.map(
    promiseResult => promiseResult.value || promiseResult.reason
  )

  /*
    workflowOrder is specified by the project owner in the project builder. If no order specified it's [].
    We must read that order after fetching workflow data from panoptes API, bc the fetchDisplayNames() function
    uses a map strategy. No order guaranteed there.
  */

  const workflowsByID = {}
  workflowsWithETC.forEach(workflow => {
    workflowsByID[workflow.id] = workflow
  })

  const workflowsInOrder = workflowOrder
    .map(workflowID => workflowsByID[workflowID])
    .filter(Boolean)

  // Append any workflows that exist but do not appear in the order.
  workflowsWithETC.forEach(workflow => {
    if (workflowsInOrder.indexOf(workflow) === -1) {
      workflowsInOrder.push(workflow)
    }
  })

  return workflowsInOrder
}

export default fetchWorkflowStatsHelper
