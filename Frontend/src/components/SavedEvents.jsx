import { useEffect, useState } from 'react'
import { BookmarkPlus, FolderOpen, Trash2 } from 'lucide-react'
import { api } from '../api'
import { formatINR } from '../utils/formatCurrency'

export default function SavedEvents({ user, venue, theme, seating, budget, guests, layout, onLoad }) {
  const [list, setList] = useState([])
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)

  async function refresh() {
    if (!user || !user.id) return
    try {
      setList(await api.savedEvents(user.id))
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    refresh()
  }, [user])

  async function save() {
    setBusy(true)
    try {
      await api.saveEvent({
        user_id: user.id,
        venue_name: name.trim() || 'Untitled Event',
        length: venue.length,
        width: venue.width,
        theme,
        seating,
        budget,
        guests,
        layout,
      })
      setName('')
      await refresh()
    } catch (e) {
      alert('Save failed: ' + e.message)
    } finally {
      setBusy(false)
    }
  }

  async function del(id) {
    if (!confirm('Delete this saved event?')) return
    await api.deleteSaved(id)
    refresh()
  }

  return (
    <div>
      <div className="section-header">
        <div>
          <h2>Saved Event Plans ({list.length})</h2>
          <p className="muted">Save your current dimensions, seating setup, and custom layout for later.</p>
        </div>
      </div>

      <div className="row" style={{ marginBottom: 20 }}>
        <label style={{ flex: 1 }}>
          Event / Venue Name
          <input
            type="text"
            value={name}
            placeholder="e.g., Sharma Wedding Reception"
            onChange={e => setName(e.target.value)}
          />
        </label>
        <button type="button" className="btn" onClick={save} disabled={busy}>
          <BookmarkPlus size={16} />
          {busy ? 'Saving…' : 'Save Current Plan'}
        </button>
      </div>

      {list.length === 0 ? (
        <div style={{ padding: 32, textAlign: 'center', border: '1px dashed var(--border-strong)', borderRadius: 12 }}>
          <p className="muted">No saved events yet. Name your current setup above and click <b>Save Current Plan</b>.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Event Name</th>
                <th>Dimensions</th>
                <th>Theme</th>
                <th>Seating</th>
                <th>Guests / Cap</th>
                <th>Budget</th>
                <th>Saved At</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.map(r => (
                <tr key={r.id}>
                  <td style={{ fontWeight: 600 }}>{r.venue_name}</td>
                  <td>{r.length} × {r.width} ft</td>
                  <td><span className="badge info">{r.theme}</span></td>
                  <td>{r.seating}</td>
                  <td>{r.guests || 0} / {r.capacity}</td>
                  <td>{formatINR(r.budget)}</td>
                  <td className="muted">{r.created_at}</td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <button type="button" className="btn" style={{ padding: '6px 11px', fontSize: '0.8rem' }} onClick={() => onLoad(r)}>
                      <FolderOpen size={14} /> Load
                    </button>{' '}
                    <button type="button" className="btn secondary" style={{ padding: '6px 10px', fontSize: '0.8rem', color: 'var(--danger)' }} onClick={() => del(r.id)} aria-label="Delete event">
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
