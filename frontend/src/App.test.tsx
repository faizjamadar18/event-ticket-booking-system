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
  expect(screen.getByRole('link', { name: 'Create an account' })).toHaveAttribute('href', '/register')
  fireEvent.click(screen.getByRole('link', { name: 'Register' }))
  expect(await screen.findByLabelText('Email')).toBeVisible()
  expect(window.location.pathname).toBe('/register')
  expect(vi.mocked(fetch).mock.calls.filter(([url]) => url === '/api/auth/me')).toHaveLength(1)
})

it.each([
  ['admin', 'Create an account'],
  ['admin', 'Register'],
  ['user', 'Create an account'],
  ['user', 'Register'],
])('takes a signed-in %s straight to the dashboard via %s', async (role, name) => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  vi.stubGlobal('fetch', vi.fn(async (url: string) =>
    url === '/api/auth/me' ? Response.json({ email: 'viewer@example.com', role }) : Response.json([])))
  render(<App />)
  const header = within(screen.getByRole('banner'))
  expect(await header.findByRole('link', { name: 'Dashboard' })).toHaveAttribute('href', '/dashboard')
  expect(screen.queryByRole('link', { name: 'Sign in' })).toBeNull()
  const link = screen.getByRole('link', { name })
  expect(link).toBeVisible()
  expect(link).toHaveAttribute('href', '/dashboard')
  fireEvent.click(link)
  expect(await screen.findByRole('button', { name: 'Log out' })).toBeVisible()
  expect(window.location.pathname).toBe('/dashboard')
})

it.each(['/login', '/register'])('shows the form immediately but blocks submission until the session resolves on %s', path => {
  window.history.replaceState(null, '', path)
  vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => {})))
  render(<App />)
  expect(screen.queryByText(/checking your session/i)).toBeNull()
  expect(screen.getByLabelText('Password')).toBeVisible()
  expect(screen.getByRole('button', { name: /log in|create account/i })).toBeDisabled()
})

it('keeps the dashboard shell visible without exposing protected actions during a session check', () => {
  window.history.replaceState(null, '', '/dashboard')
  vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => {})))
  render(<App />)
  expect(screen.getByRole('banner')).toBeVisible()
  expect(screen.queryByText(/checking your session/i)).toBeNull()
  expect(screen.queryByRole('link', { name: /create event/i })).toBeNull()
  expect(fetch).toHaveBeenCalledTimes(1)
})

it.each([
  ['/login', 'user'],
  ['/register', 'admin'],
  ['/login?demo=admin', 'admin'],
  ['/register?event=648ac708ef11223344556677', 'user'],
])('redirects a signed-in visitor from %s to the dashboard', async (path, role) => {
  window.history.replaceState(null, '', path)
  vi.stubGlobal('fetch', vi.fn(async (url: string) =>
    url === '/api/auth/me' ? Response.json({ email: 'viewer@example.com', role }) : Response.json([])))
  render(<App />)
  expect(await screen.findByRole('button', { name: 'Log out' })).toBeVisible()
  expect(window.location.pathname + window.location.search).toBe('/dashboard')
  expect(screen.queryByLabelText('Password')).toBeNull()
})

it.each(['/login', '/register'])('blocks submission when the network is offline on %s', async path => {
  window.history.replaceState(null, '', path)
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
  render(<App />)
  expect(await screen.findByRole('alert')).toBeVisible()
  expect(screen.getByLabelText('Password')).toBeVisible()
  expect(screen.getByRole('button', { name: /log in|create account/i })).toBeDisabled()
})

it.each(['/login', '/register'])('does not treat a failed session check as a guest on %s', async path => {
  window.history.replaceState(null, '', path)
  vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 503 })))
  render(<App />)
  expect(await screen.findByRole('alert')).toBeVisible()
  expect(screen.getByLabelText('Password')).toBeVisible()
  expect(screen.getByRole('button', { name: /log in|create account/i })).toBeDisabled()
})

it('restores guest access after logging out', async () => {
  window.history.replaceState(null, '', '/dashboard')
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  let signedIn = true
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    if (url === '/api/auth/logout' && init?.method === 'POST') {
      signedIn = false
      return new Response(null, { status: 204 })
    }
    if (url === '/api/auth/me') return signedIn
      ? Response.json({ email: 'viewer@example.com', role: 'user' })
      : new Response(null, { status: 401 })
    return Response.json([])
  }))
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Log out' }))
  fireEvent.click(await screen.findByRole('link', { name: 'Register' }))
  expect(await screen.findByRole('button', { name: 'Create account' })).toBeVisible()
  fireEvent.click(screen.getByRole('link', { name: 'Sign in' }))
  expect(await screen.findByRole('button', { name: 'Log in' })).toBeVisible()
})

it.each(['login', 'register'])('redirects a successful %s to the verified dashboard', async (route) => {
  window.history.replaceState(null, '', '/' + route)
  let signedIn = false
  const api = vi.fn(async (url: string) => {
    if (url === '/api/auth/' + route) {
      signedIn = true
      return new Response(null, { status: route === 'register' ? 201 : 200 })
    }
    if (url === '/api/auth/me') return signedIn
      ? Response.json({ email: 'guest@example.com', role: 'user' })
      : new Response(null, { status: 401 })
    if (url === '/api/bookings/me' || url === '/api/public/events') return Response.json([])
    throw new Error('Unexpected request: ' + url)
  })
  vi.stubGlobal('fetch', api)
  render(<App />)
  fireEvent.change(await screen.findByLabelText('Email'), { target: { value: 'guest@example.com' } })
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
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: 'Invalid email or password' }, { status: 401 })))
  render(<App />)
  fireEvent.change(await screen.findByLabelText('Email'), { target: { value: 'guest@example.com' } })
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
