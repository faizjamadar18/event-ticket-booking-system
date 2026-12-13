import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { appRoutes } from '../../backend/src/shared/routes'
import { CategoryPage } from './CategoryPage'
import { findCategoryBySlug } from './data/categories'
import { GatherFooter } from './Discovery'
import { CreateEvent, Events } from './Events'
import { MyBookings } from './MyBookings'

import { EventCalendarPage } from './EventCalendarPage'
import { GatherWordmark } from './GatherEmblem'
import { Landing } from './Landing'
import { computeSkyGradient } from './skyGradient'
import { useSessionStatus } from './useSignedIn'

function ScrollToTopOnNavigate() {
  const { pathname, hash } = useLocation()
  const prevPathname = useRef(pathname)
  useLayoutEffect(() => {
    const onlyHashChange = prevPathname.current === pathname
    prevPathname.current = pathname
    const behavior: ScrollBehavior = onlyHashChange ? 'smooth' : 'instant'
    if (hash && hash !== '#top') {
      const target = document.getElementById(hash.slice(1))
      if (target) {
        target.scrollIntoView?.({ behavior })
        return
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior })
  }, [pathname, hash])
  return null
}

function Header({ children }: { children: React.ReactNode }) {
  return <header className="account-header">
    <Link to={appRoutes.home} className="gather-brand-logo" aria-label="Gather home"><GatherWordmark /></Link>
    <nav aria-label="Account">{children}</nav>
  </header>
}

function AuthCardIcon({ register }: { register: boolean }) {
  return (
    <div className="auth-card-icon" aria-hidden="true">
      {register ? (
        <svg viewBox="0 0 36 36" fill="none">
          <circle cx="15" cy="12" r="5" fill="currentColor" fillOpacity=".133" stroke="currentColor" strokeWidth="2" />
          <path d="M6.5 28c0-4.2 3.8-7 8.5-7 3.4 0 6.3 1.4 7.7 3.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M27.5 14v7M24 17.5h7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      ) : (
        <svg viewBox="0 0 36 36" fill="none">
          <path
            d="M17.5 13.9C17.5 12.28 17.4 10.62 18.56 9.37c.56-.6 1.35-.96 2.95-1.67 2.19-.99 3.29-1.49 4.17-1.24 1.82.51 1.82 3.34 1.82 5.11v13.11c0 1.77.18 3.76-.98 5.22-.68.85-1.74 1.33-3.87 2.28-1.24.56-3.25 1.86-4.51.69-.64-.59-.64-1.73-.64-4.02V13.9Z"
            fill="currentColor"
            fillOpacity=".133"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path
            d="M17.5 30.71c-3.77 0-4.83 0-6-1.17S11.5 26.48 11.5 22.71V13.5c0-3.77 0-5.66 1.17-6.83s3.06-1.17 6.83-1.17 5.66 0 6.83 1.17c.57.57.86 1.32 1 2.48"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M2 18h11.5L9.21 13M13.5 18l-4.29 5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </div>
  )
}

function GuestPage({ register }: { register: boolean }) {
  const status = useSessionStatus()
  if (status === 'authenticated') return <Navigate to={appRoutes.dashboard} replace />
  if (status === 'checking') return <p role="status">Checking your session…</p>
  if (status === 'error') return <p role="alert">Unable to verify your session. Refresh to try again.</p>
  return <AuthForm register={register} />
}

function AuthForm({ register }: { register: boolean }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const emailId = useId()
  const passwordId = useId()
  const eventId = params.get('event')
  const selectedEvent = eventId && /^[a-f\d]{24}$/i.test(eventId) ? eventId : null
  const authQuery = selectedEvent ? `?event=${selectedEvent}` : ''
  const demo = params.get('demo')
  const demoEmail = register ? '' : demo === 'admin' ? 'admin@example.test' : demo === 'user' ? 'user@example.test' : ''
  function demoPath(role: 'admin' | 'user') {
    return `${appRoutes.login}${authQuery}${selectedEvent ? '&' : '?'}demo=${role}`
  }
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
        navigate(selectedEvent ? `/${selectedEvent}` : appRoutes.dashboard, { replace: true })
      } else {
        const details = await response.json().catch(() => ({}))
        setError(details.error || 'Unable to complete the request. Please try again.')
      }
    } catch {
      setError('Could not reach the server. Please try again.')
    } finally { setBusy(false) }
  }

  return <div className="gather-landing account-page auth-page">
    <div className="auth-ambient-bg" aria-hidden="true" />
    <Header>
      <Link to={appRoutes.home}>Discover Events</Link>
      <Link to={(register ? appRoutes.login : appRoutes.register) + authQuery}>{register ? 'Sign in' : 'Register'}</Link>
    </Header>
    <main className="auth-main">
      <section className="auth-card" aria-labelledby="auth-card-heading">
        <AuthCardIcon register={register} />
        <div className="auth-card-header">
          <h1 id="auth-card-heading">{register ? 'Create your account' : 'Welcome to Gather'}</h1>
          <p>{register ? 'Enter your email and password below to get started.' : 'Please sign in or sign up below.'}</p>
        </div>
        <form key={demoEmail} onSubmit={submit} className="auth-form">
          <div className="auth-field">
            <label htmlFor={emailId}>Email</label>
            <input
              id={emailId}
              defaultValue={demoEmail}
              name="email"
              type="email"
              placeholder="you@email.com"
              autoComplete="email"
              required
            />
          </div>
          <div className="auth-field">
            <label htmlFor={passwordId}>Password</label>
            <input
              id={passwordId}
              defaultValue={demoEmail ? 'GatherDemo2026!' : ''}
              name="password"
              type="password"
              placeholder="••••••••"
              autoComplete={register ? 'new-password' : 'current-password'}
              required
            />
          </div>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button type="submit" className="auth-submit-btn" disabled={busy}>
            {busy ? 'Please wait…' : register ? 'Create account' : 'Log in'}
          </button>
        </form>
        <div className="auth-demo">
          <p>Try a demo account</p>
          <Link to={demoPath('admin')} onClick={() => setError('')}>As Admin</Link>
          <span aria-hidden="true"> · </span>
          <Link to={demoPath('user')} onClick={() => setError('')}>As User</Link>
        </div>
      </section>
    </main>
  </div>
}

function formatNavClock(now = new Date()) {
  const hh = String(now.getHours()).padStart(2, '0')
  const mm = String(now.getMinutes()).padStart(2, '0')
  const offsetMin = -now.getTimezoneOffset()
  const sign = offsetMin >= 0 ? '+' : '-'
  const abs = Math.abs(offsetMin)
  const oh = Math.floor(abs / 60)
  const om = abs % 60
  const offset = om === 0 ? `GMT${sign}${oh}` : `GMT${sign}${oh}:${String(om).padStart(2, '0')}`
  return `${hh}:${mm} ${offset}`
}

function Dashboard({ page }: { page: 'events' | 'discover' | 'manage' | 'create' }) {
  const navigate = useNavigate()
  const [viewer, setViewer] = useState<{ role?: string } | null>(null)
  const [error, setError] = useState('')
  const [clock, setClock] = useState(() => formatNavClock())
  const [skyGradient, setSkyGradient] = useState(() => computeSkyGradient())
  const [showDivider, setShowDivider] = useState(() =>
    typeof window !== 'undefined' && window.scrollY > 24,
  )
  useEffect(() => {
    function onScroll() {
      setShowDivider(window.scrollY > 24)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  useEffect(() => {
    const id = window.setInterval(() => {
      setClock(formatNavClock())
      setSkyGradient(computeSkyGradient())
    }, 30_000)
    return () => window.clearInterval(id)
  }, [])
  useEffect(() => {
    let active = true
    async function check() {
      try {
        const response = await fetch('/api/auth/me', { cache: 'no-store' })
        if (!active) return
        if (response.status === 401) navigate(appRoutes.login, { replace: true })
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
      navigate(appRoutes.home, { replace: true })
    } catch { setError('Could not log out. Please try again.') }
  }
  const admin = viewer?.role === 'admin'
  if (viewer && !admin && (page === 'create' || page === 'manage')) {
    return <Navigate to={appRoutes.dashboard} replace />
  }
  return <div id="top" className="gather-landing account-page dashboard-page" data-page={page}>
    <div className="dashboard-sky" style={{ background: skyGradient }} aria-hidden="true" />
    <header className={showDivider ? 'dashboard-header show-divider' : 'dashboard-header'}>
      <Link to={appRoutes.home} className="gather-brand-logo" aria-label="Gather home"><GatherWordmark /></Link>
      <div className="dashboard-header-main">
        <nav aria-label="Dashboard">
          <Link to={appRoutes.dashboard} aria-label="Events" aria-current={page === 'events' ? 'page' : undefined}>
            <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16a2 2 0 0 1 2 2v4a2 2 0 0 0 0 4v4a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-4a2 2 0 0 0 0-4V6a2 2 0 0 1 2-2ZM14 4v4m0 3v2m0 3v4"/></svg>
            <span className="dashboard-nav-label">Events</span>
          </Link>
          <Link to={appRoutes.discover} aria-label="Discover" aria-current={page === 'discover' ? 'page' : undefined}>
            <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5z"/></svg>
            <span className="dashboard-nav-label">Discover</span>
          </Link>
        </nav>
        {viewer && <div className="dashboard-actions">
          <span className="dashboard-clock" aria-hidden="true">{clock}</span>
          {admin && <>
            <Link to={appRoutes.create} className="dashboard-create-link" aria-current={page === 'create' ? 'page' : undefined}>
              <span className="dashboard-action-full">Create Event</span>
              <span className="dashboard-action-short">Create</span>
            </Link>
            <Link to={appRoutes.manage} aria-current={page === 'manage' ? 'page' : undefined}>
              <span className="dashboard-action-full">Manage events</span>
              <span className="dashboard-action-short">Manage</span>
            </Link>
          </>}
          <button type="button" className="dashboard-logout" onClick={logout} aria-label="Log out" title="Log out">
            <svg className="dashboard-logout-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M14 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4"/>
              <path d="M4 12h9"/>
              <path d="M9 8l4 4-4 4"/>
            </svg>
            <span className="dashboard-logout-label">Log out</span>
          </button>
        </div>}
      </div>
    </header>
    <main className="account-main gather-container">
      {viewer && page === 'events' && <MyBookings />}
      {viewer && page === 'create' && <CreateEvent />}
      {viewer && (page === 'discover' || page === 'manage') && <Events key={page} manage={page === 'manage'} />}
      {!viewer && !error && <p role="status">Checking your session…</p>}
      {error && <p role="alert">{error}</p>}
    </main>
    <GatherFooter dashboard />
  </div>
}

function SlugRoute() {
  const { slug } = useParams<{ slug: string }>()
  const category = findCategoryBySlug(slug)
  return category ? <CategoryPage category={category} /> : <EventCalendarPage />
}

export function App() {
  return <BrowserRouter>
    <ScrollToTopOnNavigate />
    <Routes>
      <Route path={appRoutes.home} element={<Landing />} />
      <Route path={appRoutes.login} element={<GuestPage key="login" register={false} />} />
      <Route path={appRoutes.register} element={<GuestPage key="register" register />} />
      <Route path={appRoutes.dashboard} element={<Dashboard page="events" />} />
      <Route path={appRoutes.myBookings} element={<Dashboard page="events" />} />
      <Route path={appRoutes.discover} element={<Dashboard page="discover" />} />
      <Route path={appRoutes.manage} element={<Dashboard page="manage" />} />
      <Route path={appRoutes.create} element={<Dashboard page="create" />} />
      <Route path="/:slug" element={<SlugRoute />} />
      <Route path="*" element={<Navigate to={appRoutes.home} replace />} />
    </Routes>
  </BrowserRouter>
}
