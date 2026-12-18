import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import App from './App'

describe('App', () => {
  it('renders the Register new hire heading by default', () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response('[]'))))
    window.location.hash = ''
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'Register new hire' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Settings', hidden: true })).toHaveAttribute('aria-current', 'page')
  })
})
