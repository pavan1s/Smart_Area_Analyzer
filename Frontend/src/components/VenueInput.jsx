import { useState } from 'react'
import { CheckCircle2, UploadCloud, SlidersHorizontal } from 'lucide-react'
import HelpTip from './HelpTip'
import { api } from '../api'

const PRESETS = [
  { label: 'Compact (30×25)', length: 30, width: 25, guests: 40 },
  { label: 'Medium (45×35)', length: 45, width: 35, guests: 80 },
  { label: 'Grand Hall (70×50)', length: 70, width: 50, guests: 180 },
  { label: 'Banquet (90×60)', length: 90, width: 60, guests: 300 },
]

export default function VenueInput({
  venue, setVenue, theme, setTheme, seating, setSeating, budget, setBudget,
  guests, setGuests, unit = 'ft',
}) {
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  const [uploading, setUploading] = useState(false)
  const [preview, setPreview] = useState(null)
  const [detected, setDetected] = useState(null)
  const [scalePxPerFt, setScalePxPerFt] = useState(10)
  const [lastFile, setLastFile] = useState(null)

  async function checkCompat() {
    setError(null)
    try {
      setResult(await api.classify(venue.length, venue.width))
    } catch (e) {
      setError(e.message)
    }
  }

  async function analyzePlanFile(file, scaleVal) {
    if (!file) return
    setUploading(true)
    setError(null)

    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 8000)

    try {
      const data = await api.uploadPlan(file, scaleVal, controller.signal)
      clearTimeout(timeoutId)
      if (data.error) throw new Error(data.error)

      setDetected(data)
      setPreview(data.preview)
      setVenue({
        length: Math.round(data.detected_length),
        width: Math.round(data.detected_width),
      })
    } catch (err) {
      let msg = err.message || 'Unknown error'
      if (err.name === 'AbortError') {
        msg = 'Backend not responding (timeout). Is Flask running?'
      } else if (err.name === 'TypeError' || msg.includes('Failed to fetch')) {
        msg = 'Backend offline. Start Flask with: python Backend/app.py'
      }
      setError(msg)
      setDetected(null)
      setPreview(null)
    } finally {
      clearTimeout(timeoutId)
      setUploading(false)
    }
  }

  function handleUpload(e) {
    const file = e.target.files[0]
    if (!file) return
    setLastFile(file)
    analyzePlanFile(file, scalePxPerFt)
  }

  const areaSqft = (venue.length || 0) * (venue.width || 0)
  const areaDisplay = unit === 'm'
    ? `${(areaSqft * 0.092903).toFixed(1)} m² (${areaSqft.toLocaleString()} sqft)`
    : `${areaSqft.toLocaleString()} sqft`

  return (
    <div>
      <div className="section-header">
        <div>
          <h2>1. Venue &amp; Event Parameters</h2>
          <p className="muted">Enter your space dimensions, pick a preset, or upload a floor plan image.</p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {PRESETS.map(p => (
            <button
              key={p.label}
              type="button"
              className={`chip ${venue.length === p.length && venue.width === p.width ? 'active' : ''}`}
              onClick={() => {
                setVenue({ length: p.length, width: p.width })
                setGuests(p.guests)
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="form-grid">
        <label>
          Length (ft)
          <input
            type="number"
            min="10"
            value={venue.length}
            onChange={e => setVenue({ ...venue, length: Math.max(1, +e.target.value) })}
          />
        </label>

        <label>
          Width (ft)
          <input
            type="number"
            min="10"
            value={venue.width}
            onChange={e => setVenue({ ...venue, width: Math.max(1, +e.target.value) })}
          />
        </label>

        <label>
          Event Theme
          <select value={theme} onChange={e => setTheme(e.target.value)}>
            <option>Birthday</option>
            <option>Wedding</option>
            <option>Housewarming</option>
            <option>Corporate</option>
          </select>
        </label>

        <label>
          Seating Style
          <select value={seating} onChange={e => setSeating(e.target.value)}>
            <option>Round Table</option>
            <option>Dining</option>
            <option>Theatre</option>
            <option>U-Shape</option>
            <option>Cocktail</option>
          </select>
        </label>

        <label>
          Target Guests
          <input
            type="number"
            min="0"
            value={guests}
            onChange={e => setGuests(Math.max(0, +e.target.value))}
          />
        </label>

        <label>
          Budget (₹)
          <input
            type="number"
            min="0"
            value={budget}
            onChange={e => setBudget(Math.max(0, +e.target.value))}
          />
        </label>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', marginTop: 16 }}>
        <button type="button" className="btn" onClick={checkCompat}>
          <CheckCircle2 size={16} /> Check Event Compatibility
        </button>

        <label className="btn secondary" style={{ flex: 'none', minWidth: 'auto', flexDirection: 'row', cursor: 'pointer', margin: 0 }}>
          <UploadCloud size={16} />
          <span>{uploading ? 'Analyzing…' : 'Upload Floor Plan Image'}</span>
          <input type="file" accept="image/*" onChange={handleUpload} disabled={uploading} style={{ display: 'none' }} />
        </label>

        <HelpTip text="Upload a top-down 2D room sketch or architectural blueprint (PNG/JPG with dark walls on a light background). Adjust the px/ft slider afterward to match real dimensions." />

        <span className="area-tag" style={{ marginLeft: 'auto', marginTop: 0 }}>
          Total Area: <b>{areaDisplay}</b>
        </span>
      </div>

      {/* Scale Calibration Slider */}
      {lastFile && (
        <div className="row" style={{ marginTop: 14, padding: '12px 14px', background: 'var(--bg-input)', borderRadius: 10, border: '1px solid var(--border)' }}>
          <label style={{ maxWidth: 300 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <SlidersHorizontal size={14} /> Calibration Scale: <b style={{ color: 'var(--primary)' }}>{scalePxPerFt} px/ft</b>
            </span>
            <input
              type="range"
              min="2"
              max="40"
              step="1"
              value={scalePxPerFt}
              onChange={e => setScalePxPerFt(Number(e.target.value))}
            />
          </label>
          <button
            type="button"
            className="btn secondary"
            disabled={uploading}
            onClick={() => analyzePlanFile(lastFile, scalePxPerFt)}
          >
            Re-Analyze ({scalePxPerFt} px/ft)
          </button>
        </div>
      )}

      {detected && (
        <div className="compat" style={{ marginTop: 16 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, marginBottom: 10 }}>
            <h3>Detected Floor Plan</h3>
            <span className="badge ok">
              {detected.detected_width} ft × {detected.detected_length} ft ({Math.round(detected.detected_width * detected.detected_length)} sqft)
            </span>
          </div>
          {preview && (
            <img
              src={preview}
              alt="Detected boundaries"
              style={{ maxWidth: '100%', maxHeight: 260, borderRadius: 8, border: '1px solid var(--border)' }}
            />
          )}
        </div>
      )}

      {error && <p className="err">{error}</p>}

      {result && (
        <div style={{ marginTop: 18 }}>
          <h3 style={{ marginBottom: 10, fontSize: '0.95rem' }}>Event Compatibility</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Category</th>
                  <th>Min Area</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {result.events.map(ev => (
                  <tr key={ev.name}>
                    <td style={{ fontWeight: 500 }}>{ev.name}</td>
                    <td className="muted">{ev.category}</td>
                    <td>{ev.min_area} sqft</td>
                    <td>
                      <span className={`badge ${ev.compatible ? 'ok' : 'bad'}`}>
                        {ev.compatible ? 'Compatible' : `Short by ${ev.shortfall.toFixed(0)} sqft`}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
