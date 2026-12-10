import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowUpRight, BarChart3, Bike, CarFront, Eye, EyeOff, LockKeyhole, LogOut, Search, ShieldCheck } from 'lucide-react'
import { Link, Navigate } from 'react-router-dom'
import { ThemeToggle } from '../components/ThemeToggle.jsx'
import { useAdminAuth } from '../context/useAdminAuth.js'
import '../admin.css'

const EMPTY_ROWS = Object.freeze([])

function AdminBrand() {
  return (
    <Link to="/" className="brand-lockup admin-brand" aria-label="AutoCompare customer site">
      <span className="brand-mark"><CarFront size={20} aria-hidden="true" /></span>
      <span>Auto<span>Compare</span></span>
    </Link>
  )
}

function AdminHeader({ user, onSignOut }) {
  return (
    <header className="admin-header">
      <div className="admin-container admin-header__inner">
        <AdminBrand />
        <div className="admin-header__actions">
          <span className="admin-user">{user?.email}</span>
          <Link to="/" className="admin-header__site-link"><ArrowUpRight size={15} aria-hidden="true" /> Customer site</Link>
          <ThemeToggle />
          <button type="button" className="button button--secondary admin-signout" onClick={onSignOut}>
            <LogOut size={15} aria-hidden="true" /> Sign out
          </button>
        </div>
      </div>
    </header>
  )
}

function AdminMessage({ icon: Icon = ShieldCheck, title, children, action }) {
  return (
    <main className="admin-auth-page">
      <header className="admin-container admin-auth-header">
        <AdminBrand />
        <ThemeToggle />
      </header>
      <section className="admin-message-card" role="status">
        <span className="admin-message-card__icon"><Icon size={22} aria-hidden="true" /></span>
        <h1>{title}</h1>
        <p>{children}</p>
        {action}
        <Link className="admin-back-link" to="/"><ArrowLeft size={15} aria-hidden="true" /> Back to AutoCompare</Link>
      </section>
    </main>
  )
}

export function AdminLoginPage() {
  const { status, signIn, signOut, authError } = useAdminAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [signOutError, setSignOutError] = useState('')

  useEffect(() => {
    document.title = 'Admin sign in | AutoCompare'
  }, [])

  if (status === 'admin') return <Navigate to="/admin" replace />
  if (status === 'loading' || status === 'checking') {
    return <AdminMessage title="Verifying access">Checking your sign-in and admin permissions.</AdminMessage>
  }
  if (status === 'unavailable') {
    return <AdminMessage title="Admin sign-in unavailable">
      Configure the Supabase URL and public anon key to enable the owner-managed admin interface.
    </AdminMessage>
  }
  if (status === 'denied') {
    return (
      <AdminMessage
        title="Admin access not approved"
        action={(
          <button
            type="button"
            className="button button--secondary"
            onClick={() => signOut().catch((error) => setSignOutError(error.message))}
          >
            <LogOut size={15} aria-hidden="true" /> Sign out
          </button>
        )}
      >
        This signed-in email is not on the admin allowlist. Ask the site owner to approve it first.
        {signOutError && <span className="admin-inline-error" role="alert">{signOutError}</span>}
      </AdminMessage>
    )
  }
  if (status === 'error') {
    return <AdminMessage title="Could not verify access">{authError || 'Please try again later.'}</AdminMessage>
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')
    setIsSubmitting(true)
    try {
      await signIn(email, password)
    } catch (error) {
      console.error('Admin sign-in failed.', error)
      setFormError(error.message || 'Sign-in failed. Check your details and try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="admin-auth-page">
      <header className="admin-container admin-auth-header">
        <AdminBrand />
        <ThemeToggle />
      </header>
      <section className="admin-auth-card" aria-labelledby="admin-login-title">
        <span className="admin-auth-card__icon"><LockKeyhole size={22} aria-hidden="true" /></span>
        <span className="admin-eyebrow">Owner-managed access</span>
        <h1 id="admin-login-title">Admin sign in</h1>
        <p>Sign in with an approved Supabase account to view anonymous vehicle interest.</p>
        <form className="admin-login-form" aria-labelledby="admin-login-title" onSubmit={handleSubmit}>
          <div className="admin-form-field">
            <label htmlFor="admin-email">Email address <span className="admin-required">Required</span></label>
            <input
              id="admin-email"
              type="email"
              name="email"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck="false"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>
          <div className="admin-form-field">
            <label htmlFor="admin-password">Password <span className="admin-required">Required</span></label>
            <div className="admin-password-field">
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                autoComplete="current-password"
                enterKeyHint="done"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
              <button
                type="button"
                className="admin-password-toggle"
                aria-controls="admin-password"
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((current) => !current)}
              >
                {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
              </button>
            </div>
          </div>
          {formError && <p className="admin-inline-error" role="alert">{formError}</p>}
          <button type="submit" className="button button--primary admin-login-submit" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in…' : 'Sign in securely'}
          </button>
        </form>
        <Link className="admin-back-link" to="/"><ArrowLeft size={15} aria-hidden="true" /> Back to AutoCompare</Link>
      </section>
    </main>
  )
}

function validAnalyticsResponse(data) {
  if (!data || !Array.isArray(data.by_vehicle) || !Array.isArray(data.daily_activity)) return false
  if (!['searches', 'comparisons', 'vehicle_views'].every((key) => Number.isFinite(Number(data[key])))) return false
  return data.by_vehicle.every((vehicle) => (
    typeof vehicle.slug === 'string'
    && typeof vehicle.name === 'string'
    && ['car', 'bike'].includes(vehicle.vehicle_type)
    && ['searches', 'comparisons', 'views', 'total_interest'].every((key) => Number.isFinite(Number(vehicle[key])))
  )) && data.daily_activity.every((day) => (
    typeof day.date === 'string'
    && ['searches', 'comparisons', 'views', 'total'].every((key) => Number.isFinite(Number(day[key])))
  ))
}

function formatCount(value) {
  return new Intl.NumberFormat('en-IN').format(Number(value))
}

function formatActivityDate(value) {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(new Date(`${value}T00:00:00Z`))
}

function ActivityChart({ days }) {
  const peak = Math.max(1, ...days.map((day) => Number(day.total)))

  if (!days.length) {
    return <p className="admin-empty-note">No activity was recorded for this period yet.</p>
  }

  return (
    <ol className="admin-activity-list" aria-label="Daily anonymous interest">
      {days.map((day) => {
        const total = Number(day.total)
        const searchWidth = (Number(day.searches) / peak) * 100
        const compareWidth = (Number(day.comparisons) / peak) * 100
        const viewWidth = (Number(day.views) / peak) * 100
        return (
          <li className="admin-activity-row" key={day.date}>
            <time dateTime={day.date}>{formatActivityDate(day.date)}</time>
            <div className="admin-activity-row__bar" role="img" aria-label={`${formatActivityDate(day.date)}: ${formatCount(total)} activities`}>
              {searchWidth > 0 && <span className="admin-bar-search" style={{ width: `${searchWidth}%` }} />}
              {compareWidth > 0 && <span className="admin-bar-compare" style={{ width: `${compareWidth}%` }} />}
              {viewWidth > 0 && <span className="admin-bar-view" style={{ width: `${viewWidth}%` }} />}
            </div>
            <strong>{formatCount(total)}</strong>
          </li>
        )
      })}
    </ol>
  )
}

export function AdminDashboardPage() {
  const { status, user, authError, signOut, supabase: client } = useAdminAuth()
  const [rangeDays, setRangeDays] = useState(30)
  const [metrics, setMetrics] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [dataError, setDataError] = useState('')
  const [signOutError, setSignOutError] = useState('')

  useEffect(() => {
    document.title = 'Admin dashboard | AutoCompare'
  }, [])

  useEffect(() => {
    if (status !== 'admin' || !client) return undefined

    let active = true
    const since = new Date(Date.now() - (rangeDays - 1) * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
    client.rpc('get_admin_analytics', { p_since: since })
      .then(({ data, error }) => {
        if (!active) return
        if (error) throw error
        if (!validAnalyticsResponse(data)) {
          throw new Error('The analytics response was incomplete. Run the latest supabase_schema.sql and try again.')
        }
        setMetrics(data)
      })
      .catch((error) => {
        if (!active) return
        console.error('Could not load admin analytics.', error)
        setMetrics(null)
        setDataError(error.message || 'Could not load analytics. Please try again.')
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [client, rangeDays, status])

  const vehicleRows = metrics?.by_vehicle || EMPTY_ROWS
  const dailyActivity = metrics?.daily_activity || []
  const topSearched = useMemo(
    () => [...vehicleRows].filter((vehicle) => Number(vehicle.searches) > 0)
      .sort((left, right) => Number(right.searches) - Number(left.searches))
      .slice(0, 5),
    [vehicleRows],
  )
  const modelInteractions = useMemo(() => vehicleRows.reduce((totals, vehicle) => {
    totals[vehicle.vehicle_type] += Number(vehicle.total_interest)
    return totals
  }, { car: 0, bike: 0 }), [vehicleRows])

  if (status === 'signed_out') return <Navigate to="/admin/login" replace />
  if (status === 'loading' || status === 'checking') {
    return <AdminMessage title="Verifying access">Checking your sign-in and admin permissions.</AdminMessage>
  }
  if (status === 'unavailable') {
    return <AdminMessage title="Admin dashboard unavailable">Configure Supabase to enable the protected admin interface.</AdminMessage>
  }
  if (status === 'error') {
    return <AdminMessage title="Could not verify access">{authError || 'Please sign in again later.'}</AdminMessage>
  }
  if (status === 'denied') {
    return (
      <AdminMessage
        title="Admin access not approved"
        action={(
          <button
            type="button"
            className="button button--secondary"
            onClick={() => signOut().catch((error) => setSignOutError(error.message))}
          >
            <LogOut size={15} aria-hidden="true" /> Sign out
          </button>
        )}
      >
        This account is not on the owner-managed admin allowlist.
        {signOutError && <span className="admin-inline-error" role="alert">{signOutError}</span>}
      </AdminMessage>
    )
  }

  async function handleSignOut() {
    setSignOutError('')
    try {
      await signOut()
    } catch (error) {
      console.error('Admin sign-out failed.', error)
      setSignOutError(error.message || 'Could not sign out. Please try again.')
    }
  }

  const statCards = [
    { label: 'Catalog searches', value: metrics?.searches ?? 0, detail: 'Debounced searches with matches', icon: Search },
    { label: 'Comparison events', value: metrics?.comparisons ?? 0, detail: 'Vehicle comparison selections', icon: BarChart3 },
    { label: 'Vehicle detail views', value: metrics?.vehicle_views ?? 0, detail: 'Anonymous model page views', icon: Eye },
    { label: 'Car model interactions', value: modelInteractions.car, detail: 'Search matches, compare picks, and views', icon: CarFront },
    { label: 'Bike model interactions', value: modelInteractions.bike, detail: 'Search matches, compare picks, and views', icon: Bike },
  ]

  return (
    <div className="admin-app-shell">
      <AdminHeader user={user} onSignOut={handleSignOut} />
      <main className="admin-container admin-dashboard">
        <div className="admin-dashboard-heading">
          <div>
            <span className="admin-eyebrow">Admin overview</span>
            <h1>Vehicle interest</h1>
            <p>Anonymous, daily-aggregated model interest. No individual customer activity is available.</p>
          </div>
          <label className="admin-range-select">
            <span>Reporting period</span>
            <select value={rangeDays} onChange={(event) => {
              const nextRange = Number(event.target.value)
              if (nextRange === rangeDays) return
              setIsLoading(true)
              setDataError('')
              setRangeDays(nextRange)
            }}>
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
              <option value={90}>Last 90 days</option>
            </select>
          </label>
        </div>

        <aside className="admin-sales-note">
          <span className="admin-sales-note__icon"><ShieldCheck size={19} aria-hidden="true" /></span>
          <p><strong>Sales are not tracked.</strong> The site has no checkout or purchase records, so these reports show interest only—not vehicle sales or individual shoppers.</p>
        </aside>

        {signOutError && <p className="admin-inline-error" role="alert">{signOutError}</p>}
        {dataError && <p className="admin-data-error" role="alert">{dataError}</p>}
        {isLoading ? (
          <div className="admin-stat-grid" aria-busy="true" aria-label="Loading analytics">
            {Array.from({ length: 5 }, (_, index) => <div className="admin-stat-skeleton" key={index} />)}
          </div>
        ) : !dataError && metrics ? (
          <>
            <section className="admin-stat-grid" aria-label="Interest summary">
              {statCards.map(({ label, value, detail, icon: Icon }) => (
                <article className="admin-stat-card" key={label}>
                  <span className="admin-stat-card__icon"><Icon size={18} aria-hidden="true" /></span>
                  <span className="admin-stat-card__label">{label}</span>
                  <strong>{formatCount(value)}</strong>
                  <span className="admin-stat-card__detail">{detail}</span>
                </article>
              ))}
            </section>

            <div className="admin-report-grid">
              <section className="admin-panel admin-search-panel" aria-labelledby="admin-top-searches">
                <div className="admin-panel-heading">
                  <div>
                    <span className="admin-eyebrow">Popular models</span>
                    <h2 id="admin-top-searches">Most-searched vehicles</h2>
                  </div>
                  <Search size={19} aria-hidden="true" />
                </div>
                {topSearched.length ? (
                  <ol className="admin-top-list">
                    {topSearched.map((vehicle, index) => (
                      <li key={vehicle.slug}>
                        <span className="admin-top-list__rank">0{index + 1}</span>
                        <span className="admin-top-list__name"><strong>{vehicle.brand_name} {vehicle.name}</strong><small>{vehicle.vehicle_type === 'car' ? 'Car' : 'Bike'}</small></span>
                        <strong className="admin-top-list__count">{formatCount(vehicle.searches)}</strong>
                      </li>
                    ))}
                  </ol>
                ) : <p className="admin-empty-note">No matching catalog searches in this period.</p>}
              </section>

              <section className="admin-panel admin-chart-panel" aria-labelledby="admin-daily-activity">
                <div className="admin-panel-heading">
                  <div>
                    <span className="admin-eyebrow">Daily totals · UTC</span>
                    <h2 id="admin-daily-activity">Activity trend</h2>
                  </div>
                </div>
                <ActivityChart days={dailyActivity} />
                <div className="admin-chart-legend" aria-label="Activity types">
                  <span><i className="admin-bar-search" /> Searches</span>
                  <span><i className="admin-bar-compare" /> Comparisons</span>
                  <span><i className="admin-bar-view" /> Detail views</span>
                </div>
              </section>
            </div>

            <section className="admin-panel admin-table-panel" aria-labelledby="admin-vehicle-interest">
              <div className="admin-panel-heading">
                <div>
                  <span className="admin-eyebrow">Model breakdown</span>
                  <h2 id="admin-vehicle-interest">Vehicle interest by model</h2>
                </div>
              </div>
              <div className="admin-table-scroll" tabIndex="0" role="region" aria-label="Vehicle interest breakdown table">
                <table>
                  <caption className="visually-hidden">Anonymous vehicle interest for the selected reporting period</caption>
                  <thead>
                    <tr>
                      <th scope="col">Vehicle</th>
                      <th scope="col">Type</th>
                      <th scope="col">Search matches</th>
                      <th scope="col">Compare picks</th>
                      <th scope="col">Detail views</th>
                      <th scope="col">Total interactions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {vehicleRows.length ? vehicleRows.map((vehicle) => (
                      <tr key={vehicle.slug}>
                        <th scope="row">{vehicle.brand_name} {vehicle.name}</th>
                        <td>{vehicle.vehicle_type === 'car' ? 'Car' : 'Bike'}</td>
                        <td>{formatCount(vehicle.searches)}</td>
                        <td>{formatCount(vehicle.comparisons)}</td>
                        <td>{formatCount(vehicle.views)}</td>
                        <td><strong>{formatCount(vehicle.total_interest)}</strong></td>
                      </tr>
                    )) : (
                      <tr><td className="admin-table-empty" colSpan="6">No vehicle interest has been recorded in this period.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
              <p className="admin-table-note">A compare pick is counted once for each vehicle in a comparison. Counts are daily aggregates and cannot identify a person.</p>
            </section>
          </>
        ) : null}
      </main>
    </div>
  )
}
