import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import App from './App'

afterEach(() => vi.unstubAllGlobals())

describe('App', () => {
  it('lands on the onboarding templates list', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response('[]'))),
    )
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'Onboarding templates' })).toBeInTheDocument()
    expect(await screen.findByText('No onboarding templates yet')).toBeInTheDocument()
  })
})
