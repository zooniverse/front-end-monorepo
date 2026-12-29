import { render, screen } from '@testing-library/react'
import { Grommet } from 'grommet'
import { createInstance } from 'i18next'
import { I18nextProvider } from 'react-i18next'
import { vi } from 'vitest'

import BarChart from './BarChart'

describe('ProjectStatsPage > BarChart', function () {
  afterEach(() => vi.restoreAllMocks())

  async function renderChart (language, languages, dateInterval) {
    vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(languages)
    vi.spyOn(window.navigator, 'language', 'get').mockReturnValue(languages[0])
    const i18n = createInstance()
    await i18n.init({ lng: language, resources: { [language]: { screens: {} } } })

    render(
      <Grommet>
        <I18nextProvider i18n={i18n}>
          <BarChart
            data={[{ period: '2026-06-01', count: 10 }]}
            dateInterval={dateInterval}
          />
        </I18nextProvider>
      </Grommet>
    )
  }

  it.each([
    ['en', ['en-GB'], '01/06'],
    ['en', ['en-US', 'en-GB'], '6/1'],
    ['en', ['fr-FR', 'en-GB'], '01/06'],
    ['en', ['en-GB-oed', 'en-GB'], '01/06'],
    ['en', ['fr'], '6/1'],
    ['fr', ['en-US'], '01/06']
  ])('site %s with browser languages %j displays June 1 as %s', async function (language, languages, expected) {
    await renderChart(language, languages, { start_date: '2026-05-24', end_date: '2026-06-22', period: 'day' })

    // June 1 is eight days after the first tick on May 24.
    expect(screen.getAllByTestId('periodLabel')[8].textContent).toBe(expected)
  })

  it('keeps weekly labels in the site locale', async function () {
    await renderChart('en', ['en-GB'], { start_date: '2026-06-01', end_date: '2026-08-31', period: 'week' })

    expect(screen.getAllByTestId('periodLabel')[0].textContent).toBe('6/1')
  })
})
