import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { App } from './App'

afterEach(() => {
  window.history.replaceState(null, '', '/')
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('links the landing page to login and registration', () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json([])))
  render(<App />)
  expect(screen.getByRole('heading', { level: 1 })).toBeVisible()
  expect(within(screen.getByRole('banner')).getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login')
  fireEvent.click(screen.getByRole('link', { name: 'Register' }))
  expect(screen.getByLabelText('Email')).toBeVisible()
  expect(window.location.pathname).toBe('/register')
})

it.each(['login', 'register'])('redirects a successful %s to the verified dashboard', async (route) => {
  window.history.replaceState(null, '', '/' + route)
  const api = vi.fn()
    .mockResolvedValueOnce(new Response(null, { status: route === 'register' ? 201 : 200 }))
    .mockResolvedValueOnce(Response.json({ email: 'guest@example.com' }))
    .mockResolvedValueOnce(Response.json([]))
  vi.stubGlobal('fetch', api)
  render(<App />)
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'guest@example.com' } })
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'test-password' } })
  fireEvent.click(screen.getByRole('button', { name: route === 'register' ? 'Create account' : 'Log in' }))
  expect(await screen.findByRole('heading', { name: 'Upcoming events' })).toBeVisible()
  expect(window.location.pathname).toBe('/dashboard')
  expect(api).toHaveBeenCalledWith('/api/auth/' + route, expect.objectContaining({
    method: 'POST', body: JSON.stringify({ email: 'guest@example.com', password: 'test-password' }),
  }))
})

it('keeps the login form visible after a rejected attempt', async () => {
  window.history.replaceState(null, '', '/login')
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ error: 'Invalid email or password' }, { status: 401 })))
  render(<App />)
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'guest@example.com' } })
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'wrong' } })
  fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password')
  expect(window.location.pathname).toBe('/login')
})

it('redirects visitors without a session from the dashboard to login', async () => {
  window.history.replaceState(null, '', '/dashboard')
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 401 })))
  render(<App />)
  expect(await screen.findByLabelText('Password')).toBeVisible()
  expect(window.location.pathname).toBe('/login')
})
