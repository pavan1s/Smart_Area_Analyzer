import { ArrowRight, Box, Wallet, BarChart3 } from 'lucide-react'
import VenueInput from '../components/VenueInput'
import { formatINR } from '../utils/formatCurrency'

export default function EventPlannerPage({
  venue, setVenue, theme, setTheme, seating, setSeating,
  budget, setBudget, guests, setGuests, unit,
  layoutSnapshot, ecosystem, onNavigate,
}) {
  const manifest = layoutSnapshot?.manifest
  const grid = layoutSnapshot?.seating_grid
  const budgetSync = ecosystem?.budget_sync

  return (
    <>
      <section className="glass-panel">
        <VenueInput
          venue={venue} setVenue={setVenue}
          theme={theme} setTheme={setTheme}
          seating={seating} setSeating={setSeating}
          budget={budget} setBudget={setBudget}
          guests={guests} setGuests={setGuests}
          unit={unit}
        />
      </section>

      {/* Live Ecosystem Summary & Quick Navigation */}
      <section className="glass-panel">
        <div className="section-header">
          <div>
            <h2>Live Plan Summary</h2>
            <p className="muted">All modules stay synchronized with your {venue.width}×{venue.length} ft {theme} setup.</p>
          </div>
          <button type="button" className="btn" onClick={() => onNavigate('visualizer')}>
            <Box size={16} /> Open 2D &amp; 3D Studio <ArrowRight size={15} />
          </button>
        </div>

        <div className="grid-2" style={{ gap: 14 }}>
          <div className="compat" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div>
              <div className="kpi-label">Seating &amp; Layout</div>
              <div style={{ fontWeight: 700, fontSize: '1.05rem', marginTop: 4 }}>
                {manifest ? `${manifest.units_placed} ${manifest.unit_label}(s) · ${manifest.total_seats} seats` : 'Ready to generate'}
              </div>
              <div className="muted" style={{ fontSize: '0.8rem', marginTop: 2 }}>
                {grid ? (grid.fits ? `Fits ${guests} guests (${layoutSnapshot?.comfort_level})` : `Overflow by ${grid.overflow} guests`) : 'Open Studio to customize'}
              </div>
            </div>
            <button type="button" className="btn secondary" onClick={() => onNavigate('analytics')}>
              <BarChart3 size={15} /> Space &amp; Seating
            </button>
          </div>

          <div className="compat" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div>
              <div className="kpi-label">Live Budget Sync</div>
              <div style={{ fontWeight: 700, fontSize: '1.05rem', marginTop: 4 }}>
                {budgetSync ? `Est. ${formatINR(budgetSync.committed_total)}` : `Planned: ${formatINR(budget)}`}
              </div>
              <div className="muted" style={{ fontSize: '0.8rem', marginTop: 2 }}>
                {budgetSync
                  ? (budgetSync.within_budget ? `Under budget by ${formatINR(budgetSync.variance)}` : `Over budget by ${formatINR(Math.abs(budgetSync.variance))}`)
                  : 'Synced from 2D/3D items + décor'}
              </div>
            </div>
            <button type="button" className="btn secondary" onClick={() => onNavigate('budget')}>
              <Wallet size={15} /> Budget &amp; Décor
            </button>
          </div>
        </div>
      </section>
    </>
  )
}
