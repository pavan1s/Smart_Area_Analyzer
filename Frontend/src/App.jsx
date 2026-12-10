import { useEffect, useState } from 'react'
import {
  CalendarPlus, Box, Settings, BarChart3, Wallet, BookmarkCheck,
  Maximize2, Users, Layers
} from 'lucide-react'
import { api } from './api'
import { formatINR } from './utils/formatCurrency'
import AuthPage from './components/AuthPage'
import Sidebar from './components/Sidebar'
import ReportExporter from './components/ReportExporter'
import EventPlannerPage from './pages/EventPlannerPage'
import VisualizerPage from './pages/VisualizerPage'
import SpaceSeatingPage from './pages/SpaceSeatingPage'
import BudgetDecorPage from './pages/BudgetDecorPage'
import SavedEventsPage from './pages/SavedEventsPage'
import AccountSettingsPage from './pages/AccountSettingsPage'

const NAV_ITEMS = [
  { slug: '/event-planner', label: 'Event Planner', subtitle: 'Configure venue dimensions, event type, guests, and budget', icon: CalendarPlus },
  { slug: '/studio', label: '2D & 3D Studio', subtitle: 'Interactive architectural blueprint & live 3D room walkthrough', icon: Box },
  { slug: '/space-seating', label: 'Space & Seating', subtitle: 'Live zone utilization and capacity comparison across seating styles', icon: BarChart3 },
  { slug: '/budget-decor', label: 'Budget & Décor', subtitle: 'Auto-synced budget breakdown, décor checklist, and style ideas', icon: Wallet },
  { slug: '/saved-events', label: 'Saved Events', subtitle: 'Save, reload, or manage your event floor plans', icon: BookmarkCheck },
  { slug: '/account-settings', label: 'Account Settings', subtitle: 'Manage your profile and measurement preferences', icon: Settings },
]

const VALID_SLUGS = new Set(NAV_ITEMS.map(n => n.slug))

function getInitialSlug() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/'
  return VALID_SLUGS.has(path) ? path : '/event-planner'
}

export default function App() {
  const [user, setUser] = useState(null)
  const [activeSlug, setActiveSlug] = useState(getInitialSlug)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => localStorage.getItem('sidebarCollapsed') === 'true')
  const [unit, setUnit] = useState('ft')
  const [venue, setVenue] = useState({ length: 45, width: 35 })
  const [theme, setTheme] = useState('Birthday')
  const [seating, setSeating] = useState('Round Table')
  const [budget, setBudget] = useState(50000)
  const [guests, setGuests] = useState(64)
  const [layoutSnapshot, setLayoutSnapshot] = useState(null)
  const [ecosystem, setEcosystem] = useState(null)

  function navigateTo(slug) {
    const target = VALID_SLUGS.has(slug) ? slug : '/event-planner'
    if (window.location.pathname !== target) {
      window.history.pushState({}, '', target)
    }
    setActiveSlug(target)
  }

  useEffect(() => {
    // Normalize root URL "/" to "/event-planner"
    if (window.location.pathname === '/' || !VALID_SLUGS.has(window.location.pathname)) {
      window.history.replaceState({}, '', activeSlug)
    }
    const onPop = () => setActiveSlug(getInitialSlug())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [activeSlug])

  useEffect(() => {
    localStorage.setItem('sidebarCollapsed', String(sidebarCollapsed))
  }, [sidebarCollapsed])

  useEffect(() => {
    const saved = localStorage.getItem('user')
    if (saved) {
      try { setUser(JSON.parse(saved)) } catch {}
    }
  }, [])

  useEffect(() => {
    if (!user || !venue.length || !venue.width) return
    api.autoLayout(venue.length, venue.width, guests, seating, ['Stage Deck', 'Food Counter'])
      .then(setLayoutSnapshot)
      .catch(() => {})
  }, [user, venue.length, venue.width, guests, seating])

  useEffect(() => {
    if (!user || !layoutSnapshot?.blocks) return
    api.ecosystemSync({
      length: venue.length,
      width: venue.width,
      theme,
      guests,
      budget,
      blocks: layoutSnapshot.blocks,
    })
      .then(setEcosystem)
      .catch(() => {})
  }, [user, venue.length, venue.width, theme, guests, budget, layoutSnapshot])

  function handleLogin(data) {
    setUser(data.user)
    localStorage.setItem('user', JSON.stringify(data.user))
  }

  function handleLogout() {
    setUser(null)
    localStorage.removeItem('user')
  }

  if (!user) return <AuthPage onLogin={handleLogin} />

  const currentNav = NAV_ITEMS.find(n => n.slug === activeSlug) || NAV_ITEMS[0]
  const areaSqft = (venue.length || 0) * (venue.width || 0)
  const displayArea = unit === 'm' ? `${(areaSqft * 0.092903).toFixed(1)} m²` : `${areaSqft.toLocaleString()} sqft`
  const maxCap = layoutSnapshot?.seating_grid?.capacity ?? Math.floor((areaSqft * 0.55) / 12)
  const fits = guests <= maxCap

  return (
    <div className="app-container">
      {/* ─── UNIVERSAL BASE SIDEBAR ─── */}
      <Sidebar
        navItems={NAV_ITEMS}
        activeSlug={activeSlug}
        onNavigate={navigateTo}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(c => !c)}
        user={user}
        onLogout={handleLogout}
      />

      {/* ─── MAIN CONTENT ─── */}
      <main className={`main-content ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
        <header className="top-header">
          <div>
            <h1 style={{ fontSize: '1.55rem' }}>{currentNav.label}</h1>
            <p className="muted">{currentNav.subtitle}</p>
          </div>
          <ReportExporter
            venue={venue}
            theme={theme}
            seating={seating}
            budget={budget}
            guests={guests}
            layout={layoutSnapshot}
          />
        </header>

        {/* ─── KPI SUMMARY STRIP ─── */}
        <div className="kpi-grid">
          <div className="kpi-card">
            <div>
              <div className="kpi-label">Venue Area</div>
              <div className="kpi-value">{displayArea}</div>
              <div className="kpi-sub">{venue.length} × {venue.width} ft · {theme}</div>
            </div>
            <div className="kpi-icon"><Maximize2 size={18} /></div>
          </div>

          <div className="kpi-card">
            <div>
              <div className="kpi-label">Guest Fit ({seating})</div>
              <div className="kpi-value" style={{ color: fits ? 'var(--success)' : 'var(--danger)' }}>
                {guests} / {maxCap}
              </div>
              <div className="kpi-sub">
                {fits ? 'Fits comfortably' : `Overflow by ${guests - maxCap} guests`}
              </div>
            </div>
            <div className="kpi-icon" style={{ color: fits ? 'var(--success)' : 'var(--danger)', background: fits ? 'var(--success-bg)' : 'var(--danger-bg)' }}>
              <Users size={18} />
            </div>
          </div>

          <div className="kpi-card">
            <div>
              <div className="kpi-label">Space Utilization</div>
              <div className="kpi-value">{layoutSnapshot?.seating_grid?.utilization_pct ?? 0}%</div>
              <div className="kpi-sub">
                Free: {layoutSnapshot?.manifest?.free_area_sqft ?? Math.round(areaSqft * 0.5)} sqft
              </div>
            </div>
            <div className="kpi-icon" style={{ color: '#a78bfa', background: 'rgba(167, 139, 250, 0.12)' }}>
              <Layers size={18} />
            </div>
          </div>

          <div className="kpi-card">
            <div>
              <div className="kpi-label">Planned Budget</div>
              <div className="kpi-value">{formatINR(budget)}</div>
              <div className="kpi-sub">
                Est. Total: {formatINR(ecosystem?.budget_sync?.committed_total ?? layoutSnapshot?.manifest?.total_rental_cost ?? 0)}
              </div>
            </div>
            <div className="kpi-icon" style={{ color: '#fbbf24', background: 'rgba(251, 191, 36, 0.12)' }}>
              <Wallet size={18} />
            </div>
          </div>
        </div>

        {/* ─── SLUG-ROUTED PAGE MODULES ─── */}
        {activeSlug === '/event-planner' && (
          <EventPlannerPage
            venue={venue} setVenue={setVenue}
            theme={theme} setTheme={setTheme}
            seating={seating} setSeating={setSeating}
            budget={budget} setBudget={setBudget}
            guests={guests} setGuests={setGuests}
            unit={unit}
            layoutSnapshot={layoutSnapshot}
            ecosystem={ecosystem}
            onNavigate={(id) => {
              const map = { visualizer: '/studio', analytics: '/space-seating', budget: '/budget-decor' }
              navigateTo(map[id] || '/event-planner')
            }}
          />
        )}

        {activeSlug === '/studio' && (
          <VisualizerPage
            venue={venue}
            setVenue={setVenue}
            seating={seating}
            setSeating={setSeating}
            guests={guests}
            theme={theme}
            onLayoutChange={setLayoutSnapshot}
          />
        )}

        {activeSlug === '/space-seating' && (
          <SpaceSeatingPage
            venue={venue}
            guests={guests}
            ecosystem={ecosystem}
          />
        )}

        {activeSlug === '/budget-decor' && (
          <BudgetDecorPage
            venue={venue}
            theme={theme}
            budget={budget}
            guests={guests}
            ecosystem={ecosystem}
            layoutSnapshot={layoutSnapshot}
          />
        )}

        {activeSlug === '/saved-events' && (
          <SavedEventsPage
            user={user}
            venue={venue}
            theme={theme}
            seating={seating}
            budget={budget}
            guests={guests}
            layoutSnapshot={layoutSnapshot}
            onLoad={(r) => {
              setVenue({ length: r.length, width: r.width })
              setTheme(r.theme)
              setSeating(r.seating)
              setBudget(r.budget)
              if (r.guests) setGuests(r.guests)
              navigateTo('/studio')
            }}
          />
        )}

        {activeSlug === '/account-settings' && (
          <AccountSettingsPage
            user={user}
            unit={unit}
            setUnit={setUnit}
          />
        )}
      </main>
    </div>
  )
}
