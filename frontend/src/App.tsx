import { useEffect, useState, type FormEvent } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { Events } from './Events'
import { MyBookings } from './MyBookings'

function Brand() {
  return <Link to="/" className="brand" aria-label="Gather home"><span aria-hidden="true">✳</span> Gather</Link>
}

function Header({ children }: { children: React.ReactNode }) {
  return <header><Brand /><nav aria-label="Account">{children}</nav></header>
}

function Landing() {
  return <>
    <Header><Link to="/login">Login</Link><Link className="pill" to="/register">Register</Link></Header>
    <main className="hero">
      <div>
        <h1>Good things<br />happen <em>together.</em></h1>
        <p>Discover events and keep your tickets in one place.</p>
        <Link className="pill hero-action" to="/register">Create an account <span aria-hidden="true">↗</span></Link>
      </div>
      <div aria-hidden="true" className="art"><div className="ticket back" /><div className="ticket front"><i>✳</i><b /></div></div>
    </main>
  </>
}

function AuthForm({ register }: { register: boolean }) {
  const navigate = useNavigate()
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
        navigate('/dashboard', { replace: true })
      } else {
        const details = await response.json().catch(() => ({}))
        setError(details.error || 'Unable to complete the request. Please try again.')
      }
    } catch {
      setError('Could not reach the server. Please try again.')
    } finally { setBusy(false) }
  }

  return <>
    <Header><Link to={register ? '/login' : '/register'}>{register ? 'Login' : 'Register'}</Link></Header>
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

export function App() {
  return <BrowserRouter><Routes>
    <Route path="/" element={<Landing />} />
    <Route path="/login" element={<AuthForm key="login" register={false} />} />
    <Route path="/register" element={<AuthForm key="register" register />} />
    <Route path="/dashboard" element={<Dashboard />} />
    <Route path="/my-bookings" element={<Dashboard bookings />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></BrowserRouter>
}
