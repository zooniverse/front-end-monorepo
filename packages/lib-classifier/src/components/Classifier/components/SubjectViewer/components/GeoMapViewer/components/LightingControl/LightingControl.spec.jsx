import { fireEvent, render, screen } from '@testing-library/react'

import LightingControl from './LightingControl'

const LIGHTING = { azimuth: 315, elevation: 30, exaggeration: 1 }

describe('Component > GeoMapViewer > LightingControl', function () {
  it('renders a slider for sun azimuth, sun elevation and vertical exaggeration', function () {
    render(<LightingControl lighting={LIGHTING} onChange={() => {}} />)
    expect(screen.getByRole('slider', { name: /sun azimuth/i })).to.exist
    expect(screen.getByRole('slider', { name: /sun elevation/i })).to.exist
    expect(screen.getByRole('slider', { name: /exaggeration/i })).to.exist
  })

  it('shows the current values', function () {
    render(<LightingControl lighting={LIGHTING} onChange={() => {}} />)
    expect(screen.getByRole('slider', { name: /sun azimuth/i }).value).to.equal('315')
    expect(screen.getByRole('slider', { name: /sun elevation/i }).value).to.equal('30')
  })

  it('rounds the values it reads out to 1 decimal', function () {
    render(<LightingControl lighting={{ ...LIGHTING, azimuth: 138.2532 }} onChange={() => {}} />)
    expect(screen.getByText('Sun azimuth: 138.3°')).to.exist
  })

  it('locks the sliders it is told to lock', function () {
    render(<LightingControl lighting={LIGHTING} locked={['azimuth', 'elevation']} onChange={() => {}} />)
    expect(screen.getByRole('slider', { name: /sun azimuth/i }).disabled).to.equal(true)
    expect(screen.getByRole('slider', { name: /sun elevation/i }).disabled).to.equal(true)
    expect(screen.getByRole('slider', { name: /exaggeration/i }).disabled).to.equal(false)
  })

  it('reports a moved slider as a lighting change', function () {
    const changes = []
    render(<LightingControl lighting={LIGHTING} onChange={change => changes.push(change)} />)
    fireEvent.change(screen.getByRole('slider', { name: /sun elevation/i }), { target: { value: '12' } })
    expect(changes).to.deep.equal([{ elevation: 12 }])
  })
})
