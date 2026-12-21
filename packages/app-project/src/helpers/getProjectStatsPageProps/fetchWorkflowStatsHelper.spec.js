import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import fetchWorkflowStatsHelper from './fetchWorkflowStatsHelper'

const mockPanoptesGet = vi.hoisted(() => vi.fn())

vi.mock('@zooniverse/panoptes-js', () => ({
  panoptes: { get: mockPanoptesGet }
}))

vi.mock('../fetchWorkflowsHelper/fetchWorkflowsHelper', () => ({
  fetchDisplayNames: vi.fn(async () => ({}))
}))

describe('Helpers > fetchWorkflowStatsHelper > ETC', function () {
  const originalFetch = global.fetch

  beforeEach(function () {
    // Today is 2026-10-03, so the stats window ends on 2026-10-02 (yesterday, UTC)
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-10-03T12:00:00.000Z'))
  })

  afterEach(function () {
    vi.useRealTimers()
    global.fetch = originalFetch
    mockPanoptesGet.mockReset()
  })

  it('should count days with no classifications when estimating time to completion', async function () {
    // 730 classifications needed in total, 365 done, all 365 by one volunteer on 2026-09-26.
    // Nothing since, so the 7 days 2026-09-26 to 2026-10-02 give a rate of 365 / 7 per day.
    // The remaining 365 classifications should take 7 days.
    mockPanoptesGet.mockResolvedValue({
      body: {
        meta: {},
        workflows: [{
          id: '1',
          classifications_count: 365,
          completeness: 0.5,
          configuration: {},
          display_name: 'Ancona',
          grouped: false,
          prioritized: false,
          retirement: { options: { count: 1 } },
          retired_set_member_subjects_count: 0,
          subjects_count: 730
        }]
      }
    })
    global.fetch = vi.fn(async () => ({
      json: async () => ({
        data: [{ count: 365, period: '2026-09-26T00:00:00.000Z' }],
        total_count: 365
      })
    }))

    const [workflow] = await fetchWorkflowStatsHelper('en', ['1'], 'staging', [])

    expect(workflow.etc).to.equal(7)
  })
})
