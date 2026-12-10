import { useEffect, useState } from 'react'
import { api } from '../api'

export default function DecorationGallery({ venue, theme, guests }) {
  const [decorationStyles, setDecorationStyles] = useState([])
  const [activeStyle, setActiveStyle] = useState(null)
  const [offset, setOffset] = useState(0)
  const [hasMore, setHasMore] = useState(true)
  const [loadingStyles, setLoadingStyles] = useState(false)
  const [stylesError, setStylesError] = useState(null)

  useEffect(() => {
    if (!venue.length || !venue.width) return
    setDecorationStyles([])
    setOffset(0)
    setHasMore(true)
    fetchStyles(0, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [venue.length, venue.width, guests, theme])

  async function fetchStyles(currentOffset, reset = false) {
    setLoadingStyles(true)
    setStylesError(null)
    try {
      const data = await api.decorationStyles(venue.length, venue.width, theme, guests, currentOffset, 6)
      if (reset) setDecorationStyles(data.styles)
      else setDecorationStyles(prev => [...prev, ...data.styles])
      setOffset(data.next_offset)
      setHasMore(data.has_more)
    } catch (e) {
      setStylesError(e.message)
    } finally {
      setLoadingStyles(false)
    }
  }

  return (
    <div>
      <div className="section-header">
        <div>
          <h2>Decoration Inspiration ({theme})</h2>
          <p className="muted">Curated theme concepts matched to your {venue.width}×{venue.length} ft space. Click any card to enlarge.</p>
        </div>
      </div>

      {stylesError && <p className="err">⚠️ {stylesError}</p>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
        {decorationStyles.map(s => (
          <div
            key={s.id}
            onClick={() => setActiveStyle(s)}
            style={{
              background: 'var(--bg-surface)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              padding: 10,
              cursor: 'pointer',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <img
              src={s.image}
              alt={s.name}
              style={{ width: '100%', height: '170px', objectFit: 'cover', borderRadius: '8px' }}
            />
            {s.blueprint && (
              <div style={{ marginTop: 8, background: 'var(--bg-input)', borderRadius: 8, padding: 6, border: '1px solid var(--border)' }}>
                <img src={s.blueprint} alt="Layout Blueprint" style={{ width: '100%', height: 'auto', borderRadius: 4 }} />
              </div>
            )}
            <h4 style={{ margin: '10px 0 4px', color: 'var(--text-main)', fontSize: '0.95rem' }}>{s.name}</h4>
            <p className="muted" style={{ margin: 0, fontSize: '0.78rem' }}>{s.description}</p>
          </div>
        ))}
      </div>

      {hasMore && (
        <div style={{ textAlign: 'center', marginTop: 18 }}>
          <button type="button" className="btn secondary" onClick={() => fetchStyles(offset)} disabled={loadingStyles}>
            {loadingStyles ? 'Loading…' : 'Load More Ideas'}
          </button>
        </div>
      )}

      {activeStyle && (
        <div onClick={() => setActiveStyle(null)} className="modal-overlay" style={{ cursor: 'zoom-out' }}>
          <div style={{ maxWidth: '90vw', maxHeight: '90vh' }}>
            <img src={activeStyle.image} alt={activeStyle.name} style={{ maxWidth: '100%', maxHeight: '80vh', borderRadius: 10, border: '2px solid var(--primary)' }} />
            <p style={{ color: 'white', textAlign: 'center', marginTop: 12, fontSize: '1.05rem' }}>
              <b>{activeStyle.name}</b> — {activeStyle.description}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
