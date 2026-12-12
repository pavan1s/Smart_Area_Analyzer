import { useEffect, useRef, useState } from 'react'
import { Layers, Box, Columns, Plus, X, ChevronDown, Check } from 'lucide-react'
import ThreeLayout from './ThreeLayout'
import Blueprint2D from './Blueprint2D'
import HelpTip from './HelpTip'
import DecorationGallery from './DecorationGallery'
import { api } from '../api'
import { formatINR } from '../utils/formatCurrency'

const THEME_DEFAULTS = {
  Birthday: ['Stage Deck', 'Food Counter', 'Cake / Gift Table', 'Photo Booth'],
  Wedding: ['Mandap / Altar', 'Food Counter', 'Dance Floor', 'Photo Booth'],
  Housewarming: ['Pooja Area', 'Food Counter'],
  Corporate: ['Stage Deck', 'Registration Desk', 'Food Counter'],
}

const ZONE_GROUPS = [
  { group: 'Core & Focal', items: ['Stage Deck', 'Mandap / Altar', 'Registration Desk'] },
  { group: 'Hospitality', items: ['Food Counter', 'Cake / Gift Table', 'Pooja Area'] },
  { group: 'Entertainment', items: ['Photo Booth', 'Dance Floor', 'DJ Booth', 'Kids Play Zone'] },
]

export default function LayoutCanvas({ venue, setVenue, seating, setSeating, guests, theme, onLayoutChange }) {
  const [selected, setSelected] = useState(() => THEME_DEFAULTS[theme] || ['Stage Deck', 'Food Counter'])
  const [zoneMenuOpen, setZoneMenuOpen] = useState(false)
  const [layout, setLayout] = useState(null)
  const [viewMode, setViewMode] = useState('split') // '2d' | '3d' | 'split'
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [suggestFeedback, setSuggestFeedback] = useState(null)
  const layoutRequest = useRef(0)

  useEffect(() => {
    setSelected(THEME_DEFAULTS[theme] || ['Stage Deck', 'Food Counter'])
    setSuggestFeedback(null)
  }, [theme])

  useEffect(() => {
    if (!venue.length || !venue.width) return
    generateLayout()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [venue.length, venue.width, guests, selected, seating])

  async function generateLayout(L = venue.length, W = venue.width, G = guests, S = seating, A = selected) {
    const requestId = ++layoutRequest.current
    setLoading(true)
    setError(null)
    setSuggestFeedback(null)
    try {
      const data = await api.autoLayout(L, W, G, S, A)
      if (requestId !== layoutRequest.current) return
      setLayout(data)
      onLayoutChange?.(data)
    } catch (e) {
      if (requestId === layoutRequest.current) setError(e.message)
    } finally {
      if (requestId === layoutRequest.current) setLoading(false)
    }
  }

  function handleBlocksChange(newBlocks) {
    const seatsPlaced = newBlocks.reduce((acc, b) => acc + (b.seats || 0), 0)
    const totalCost = newBlocks.reduce((acc, b) => acc + (b.cost || 0), 0)
    const occupiedArea = newBlocks.filter(b => b.type !== 'aisle').reduce((acc, b) => acc + b.w * b.h, 0)
    const area = (venue.length || 1) * (venue.width || 1)

    const updated = {
      ...layout,
      blocks: newBlocks,
      seating_grid: {
        ...layout?.seating_grid,
        chairs_total: seatsPlaced,
        capacity: Math.max(seatsPlaced, layout?.seating_grid?.capacity || 0),
        fits: guests <= Math.max(seatsPlaced, layout?.seating_grid?.capacity || 0),
        utilization_pct: Number(Math.min(100, (occupiedArea / area) * 100).toFixed(1)),
      },
      manifest: {
        ...layout?.manifest,
        total_seats: seatsPlaced,
        total_rental_cost: Math.round(totalCost),
        free_area_sqft: Number(Math.max(0, area - occupiedArea).toFixed(1)),
      },
    }
    setLayout(updated)
    onLayoutChange?.(updated)
  }

  function toggleAsset(name) {
    setSelected(prev => (prev.includes(name) ? prev.filter(n => n !== name) : [...prev, name]))
  }

  function applySuggestion(action) {
    if (action.type === 'seating' && action.seating) {
      setSeating?.(action.seating)
    } else if (action.type === 'venue' && action.length && action.width) {
      setVenue?.({ length: action.length, width: action.width })
    }
    setSuggestFeedback(null)
  }

  const grid = layout?.seating_grid
  const manifest = layout?.manifest
  const actions = layout?.recommendation_actions || []

  return (
    <div>
      {/* Header + View Switcher */}
      <div className="section-header" style={{ marginBottom: 14 }}>
        <div>
          <h2>
            2. Interactive 2D &amp; 3D Space Visualizer
            <HelpTip text="Manage active event zones with + Add Zone, click + Round / + Dining in the 2D bar to auto-place tables in free space, or drag/resize any item." />
          </h2>
          <p className="muted">Auto-arranged for <b>{theme}</b> in a {venue.width}×{venue.length} ft hall.</p>
        </div>

        <div className="segmented">
          <button type="button" className={viewMode === 'split' ? 'active' : ''}
            onClick={() => setViewMode('split')}><Columns size={14} /> Split</button>
          <button type="button" className={viewMode === '2d' ? 'active' : ''}
            onClick={() => setViewMode('2d')}><Layers size={14} /> 2D Blueprint</button>
          <button type="button" className={viewMode === '3d' ? 'active' : ''}
            onClick={() => setViewMode('3d')}><Box size={14} /> 3D View</button>
        </div>
      </div>

      {/* Compact Single-Row Zone Manager + Status Badges */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 14 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="btn secondary"
              style={{ padding: '5px 11px', fontSize: '0.8rem', borderRadius: 999 }}
              onClick={() => setZoneMenuOpen(v => !v)}
            >
              <Plus size={13} /> Zones ({selected.length}) <ChevronDown size={13} />
            </button>
            {zoneMenuOpen && (
              <div className="zone-menu" onMouseLeave={() => setZoneMenuOpen(false)}>
                {ZONE_GROUPS.map(g => (
                  <div key={g.group}>
                    <div className="zone-menu-group">{g.group}</div>
                    {g.items.map(name => {
                      const active = selected.includes(name)
                      return (
                        <button key={name} type="button" className="zone-menu-item" onClick={() => toggleAsset(name)}>
                          <span>{name}</span>
                          {active && <Check size={14} color="var(--primary)" />}
                        </button>
                      )
                    })}
                  </div>
                ))}
              </div>
            )}
          </div>

          {selected.map(name => (
            <span key={name} className="chip active" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, cursor: 'default' }}>
              {name}
              <button
                type="button"
                onClick={() => toggleAsset(name)}
                aria-label={`Remove ${name}`}
                style={{ border: 'none', background: 'transparent', color: 'inherit', cursor: 'pointer', display: 'inline-flex', padding: 0 }}
              >
                <X size={12} />
              </button>
            </span>
          ))}
        </div>

        {grid && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <span className={`badge ${grid.fits ? 'ok' : 'bad'}`}>
              {grid.fits ? `Fits ${guests} / ${grid.capacity} seats` : `Overflow: ${grid.capacity} / ${guests}`}
            </span>
            {layout?.comfort_level && (
              <span className={`badge ${layout.comfort_level === 'Optimal' ? 'ok' : layout.comfort_level === 'Overflow' ? 'bad' : 'warn'}`}>
                {layout.comfort_level}
              </span>
            )}
            {layout?.strategy_used && <span className="badge info">{layout.strategy_used}</span>}
          </div>
        )}
      </div>

      {/* Smart Auto-Suggestion / Overflow Feedback with 1-Click Apply */}
      {(suggestFeedback || actions.length > 0) && (
        <div style={{
          padding: '10px 14px', borderRadius: 10, marginBottom: 14,
          background: 'var(--banner-bad-bg)', border: '1px solid var(--banner-bad-border)',
          fontSize: '0.83rem', color: 'var(--text-main)',
          display: 'flex', flexDirection: 'column', gap: 8
        }}>
          {suggestFeedback && <div><b>Auto-Suggestion:</b> {suggestFeedback}</div>}
          {actions.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <b>Auto-Suggestions:</b>
              {actions.map(act => (
                <div key={act.id} style={{
                  display: 'inline-flex', alignItems: 'center', gap: 8,
                  background: 'var(--bg-surface)', border: '1px solid var(--border-strong)',
                  borderRadius: 8, padding: '4px 6px 4px 10px'
                }}>
                  <span>{act.label}</span>
                  <button
                    type="button"
                    className="btn"
                    style={{ padding: '4px 10px', fontSize: '0.76rem' }}
                    onClick={() => applySuggestion(act)}
                  >
                    Apply
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {loading && <p className="muted">Updating layout…</p>}
      {error && <p className="err">⚠️ {error}</p>}

      {/* 2D + 3D Canvas Workspace (1:1 Top & Bottom Alignment) */}
      {layout && (
        <div className={viewMode === 'split' ? 'grid-2' : ''} style={{ alignItems: 'start' }}>
          {(viewMode === '2d' || viewMode === 'split') && (
            <Blueprint2D
              venue={venue}
              blocks={layout.blocks}
              onChangeBlocks={handleBlocksChange}
              onResetLayout={() => generateLayout()}
              onSuggestFeedback={setSuggestFeedback}
            />
          )}
          {(viewMode === '3d' || viewMode === 'split') && (
            <ThreeLayout layout={layout} venue={venue} seating={seating} theme={theme} />
          )}
        </div>
      )}

      {/* Clean Bottom Manifest Strip */}
      {manifest && (
        <div style={{
          marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border)',
          display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12,
          fontSize: '0.84rem', color: 'var(--text-muted)'
        }}>
          <span>
            Placed: <b style={{ color: 'var(--text-main)' }}>{manifest.units_placed} {manifest.unit_label}(s)</b> ({manifest.total_seats} seats)
          </span>
          <span>
            Free Space: <b style={{ color: 'var(--text-main)' }}>{manifest.free_area_sqft} sqft</b>
          </span>
          <span>
            Est. Furniture Rental: <b style={{ color: 'var(--primary)' }}>{formatINR(manifest.total_rental_cost)}</b>
          </span>
        </div>
      )}
      <DecorationGallery venue={venue} theme={theme} seating={seating} guests={guests} blocks={layout?.blocks || []} layoutLoading={loading || layout?.seating_style !== seating} />
    </div>
  )
}
