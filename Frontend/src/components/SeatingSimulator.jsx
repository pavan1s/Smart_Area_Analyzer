import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'
import { api } from '../api'

export default function SeatingSimulator({ venue, guests = 0 }) {
  const [data, setData] = useState(null)

  useEffect(() => {
    if (!venue.length || !venue.width) return
    api.seating(venue.length, venue.width).then(setData).catch(console.error)
  }, [venue])

  if (!data) return <p className="muted">Loading layouts…</p>

  const max = Math.max(...data.layouts.map(l => l.capacity), 1)

  return (
    <div>
      <h2>Seating Capacity Simulator</h2>
      <p className="muted">
        Usable seating area: <b>{data.usable_area} sqft</b> · Target guests: <b>{guests}</b>
      </p>

      <div style={{ width: '100%', height: 220, marginTop: 16 }}>
        <ResponsiveContainer>
          <BarChart data={data.layouts} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
            <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
            <YAxis stroke="#94a3b8" fontSize={12} />
            <Tooltip
              contentStyle={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-main)' }}
            />
            {guests > 0 && <ReferenceLine y={guests} stroke="#4ade80" strokeDasharray="4 4" />}
            <Bar dataKey="capacity" fill="#38bdf8" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div style={{ marginTop: 16 }}>
        {data.layouts.map(l => (
          <div key={l.name} className="bar-row">
            <div className="bar-label">
              {l.name}{' '}
              <span className="muted">({l.sqft_per_person} sqft/p)</span>
            </div>
            <div className="bar">
              <div
                className="bar-fill"
                style={{ width: `${(l.capacity / max) * 100}%` }}
              />
            </div>
            <div className="bar-val">{l.capacity}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
