import { useEffect, useState, type FormEvent } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { CategoryPage } from './CategoryPage'
import { findCategoryBySlug } from './data/categories'
import { Events } from './Events'
import { MyBookings } from './MyBookings'

import { EventCalendarPage } from './EventCalendarPage'
import { Landing } from './Landing'

function Brand() {
  return <Link to="/" className="brand" aria-label="Gather home"><span aria-hidden="true">✳</span> Gather</Link>
}

function Header({ children }: { children: React.ReactNode }) {
  return <header><Brand /><nav aria-label="Account">{children}</nav></header>
}

function AuthForm({ register }: { register: boolean }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const eventId = params.get('event')
  const selectedEvent = eventId && /^[a-f\d]{24}$/i.test(eventId) ? eventId : null
  const authQuery = selectedEvent ? `?event=${selectedEvent}` : ''
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const fields = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/auth/' + (register ? 'register' : 'login'), {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: fields.get('email'), password: fields.get('password') }),
      })
      if (response.ok) {
        navigate(selectedEvent ? `/${selectedEvent}` : '/dashboard', { replace: true })
      } else {
        const details = await response.json().catch(() => ({}))
        setError(details.error || 'Unable to complete the request. Please try again.')
      }
    } catch {
      setError('Could not reach the server. Please try again.')
    } finally { setBusy(false) }
  }

  return <>
    <Header><Link to={(register ? '/login' : '/register') + authQuery}>{register ? 'Login' : 'Register'}</Link></Header>
    <main className="panel">
      <h1>{register ? 'Create an account' : 'Welcome back'}</h1>
      <form onSubmit={submit} className="grid gap-5">
        <label>Email<input name="email" type="email" autoComplete="email" required /></label>
        <label>Password<input name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'} required /></label>
        {error && <p role="alert">{error}</p>}
        <button className="pill" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Log in'}</button>
      </form>
    </main>
  </>
}

function Dashboard({ bookings = false }: { bookings?: boolean }) {
  const navigate = useNavigate()
  const [viewer, setViewer] = useState<{ role?: string } | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    async function check() {
      try {
        const response = await fetch('/api/auth/me', { cache: 'no-store' })
        if (!active) return
        if (response.status === 401) navigate('/login', { replace: true })
        else if (response.ok) {
          const account = await response.json()
          if (active) setViewer(account)
        }
        else setError('Unable to load your dashboard. Refresh to try again.')
      } catch {
        if (active) setError('Unable to reach the server. Refresh to try again.')
      }
    }
    void check()
    return () => { active = false }
  }, [navigate])
  async function logout() {
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST' })
      if (!response.ok) throw new Error()
      navigate('/', { replace: true })
    } catch { setError('Could not log out. Please try again.') }
  }
  return <>
    <Header>{viewer && <>
      {bookings ? <Link to="/dashboard">Upcoming events</Link> : <Link to="/my-bookings">My Bookings</Link>}
      <button onClick={logout}>Log out</button>
    </>}</Header>
    <main>
      {viewer && (bookings ? <MyBookings /> : <Events admin={viewer.role === 'admin'} />)}
      {!viewer && !error && <p role="status">Checking your session…</p>}
      {error && <p role="alert">{error}</p>}
    </main>
  </>
}

function SlugRoute() {
  const { slug } = useParams<{ slug: string }>()
  const category = findCategoryBySlug(slug)
  return category ? <CategoryPage category={category} /> : <EventCalendarPage />
}

export function App() {
  return <BrowserRouter><Routes>
    <Route path="/" element={<Landing />} />
    <Route path="/login" element={<AuthForm key="login" register={false} />} />
    <Route path="/register" element={<AuthForm key="register" register />} />
    <Route path="/dashboard" element={<Dashboard />} />
    <Route path="/my-bookings" element={<Dashboard bookings />} />
    <Route path="/:slug" element={<SlugRoute />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></BrowserRouter>
}
