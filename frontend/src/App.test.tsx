import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { App } from './App'

afterEach(() => {
  window.history.replaceState(null, '', '/')
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('links the landing page to login and registration', async () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  vi.stubGlobal('fetch', vi.fn(async (url: string) => url === '/api/auth/me' ? new Response(null, { status: 401 }) : Response.json([])))
  render(<App />)
  expect(screen.getByRole('heading', { level: 1 })).toBeVisible()
  expect(await within(screen.getByRole('banner')).findByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login')
  fireEvent.click(screen.getByRole('link', { name: 'Register' }))
  expect(screen.getByLabelText('Email')).toBeVisible()
  expect(window.location.pathname).toBe('/register')
})

it.each(['admin', 'user'])('links a signed-in %s to the dashboard from the landing page', async role => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  vi.stubGlobal('fetch', vi.fn(async (url: string) =>
    url === '/api/auth/me' ? Response.json({ email: 'viewer@example.com', role }) : Response.json([])))
  render(<App />)
  const header = within(screen.getByRole('banner'))
  expect(await header.findByRole('link', { name: 'Dashboard' })).toHaveAttribute('href', '/dashboard')
  expect(screen.queryByRole('link', { name: 'Sign in' })).toBeNull()
})

it.each(['login', 'register'])('redirects a successful %s to the verified dashboard', async (route) => {
  window.history.replaceState(null, '', '/' + route)
  const api = vi.fn(async (url: string) => {
    if (url === '/api/auth/' + route) return new Response(null, { status: route === 'register' ? 201 : 200 })
    if (url === '/api/auth/me') return Response.json({ email: 'guest@example.com', role: 'user' })
    if (url === '/api/bookings/me' || url === '/api/public/events') return Response.json([])
    throw new Error('Unexpected request: ' + url)
  })
  vi.stubGlobal('fetch', api)
  render(<App />)
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'guest@example.com' } })
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'test-password' } })
  fireEvent.click(screen.getByRole('button', { name: route === 'register' ? 'Create account' : 'Log in' }))
  expect(await screen.findByText('No upcoming bookings.')).toBeVisible()
  expect(screen.getByRole('heading', { name: 'Events', level: 1 })).toBeVisible()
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
