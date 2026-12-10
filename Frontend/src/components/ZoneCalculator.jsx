import { useEffect, useState } from 'react'
import HelpTip from './HelpTip'
import { api } from '../api'

const ZONE_COLORS = {
  stage: '#a78bfa',
  zones: '#fb923c',
  aisle: '#facc15',
  seating: '#38bdf8',
  free: '#4ade80',
  entrance: '#38bdf8',
  food: '#fb923c',
  decor: '#f472b6',
}

export default function ZoneCalculator({ venue, liveEcosystem }) {
  const [fallback, setFallback] = useState(null)

  useEffect(() => {
    if (liveEcosystem?.zones || !venue.length || !venue.width) return
    api.zones(venue.length, venue.width).then(setFallback).catch(console.error)
  }, [venue, liveEcosystem])

  const zonesMap = liveEcosystem?.zones || fallback?.zones
  const totalArea = liveEcosystem?.total_area || fallback?.total_area || (venue.length * venue.width)

  if (!zonesMap) return <p className="muted">Calculating live zones…</p>

  const entries = Object.entries(zonesMap)

  return (
    <div>
      <div className="section-header">
        <div>
          <h2>
            Zone Allocation
            <HelpTip text="Live area breakdown calculated directly from the zones, aisles, and furniture placed in your 2D/3D layout." />
          </h2>
          <p className="muted">
            Total Area: <b>{totalArea} sqft</b>
            {liveEcosystem ? ` · ${liveEcosystem.total_seats} active seats` : ''}
          </p>
        </div>
      </div>

      {/* Stacked Allocation Bar */}
      <div style={{ display: 'flex', height: 14, borderRadius: 999, overflow: 'hidden', border: '1px solid var(--border)', marginBottom: 16 }}>
        {entries.map(([k, z]) => (
          <div
            key={k}
            title={`${z.label}: ${z.percent}%`}
            style={{ width: `${Math.max(0, z.percent)}%`, background: ZONE_COLORS[k] || '#64748b' }}
          />
        ))}
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Zone</th>
              <th>Share</th>
              <th style={{ textAlign: 'right' }}>Area (sqft)</th>
            </tr>
          </thead>
          <tbody>
            {entries.map(([k, z]) => (
              <tr key={k}>
                <td style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ width: 10, height: 10, borderRadius: '50%', background: ZONE_COLORS[k] || '#64748b', display: 'inline-block' }} />
                  {z.label}
                </td>
                <td>{z.percent}%</td>
                <td style={{ textAlign: 'right', fontWeight: 600 }}>{z.area}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
