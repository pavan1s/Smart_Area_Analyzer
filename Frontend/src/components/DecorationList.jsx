import { useEffect, useState } from 'react'
import { api } from '../api'
import { formatINR } from '../utils/formatCurrency'

export default function DecorationList({ venue, theme, guests, blocks = [] }) {
  const [data, setData] = useState(null)

  useEffect(() => {
    if (!venue.length || !venue.width) return
    api.decoration(theme, venue.length, venue.width, guests, blocks)
      .then(setData)
      .catch(console.error)
  }, [venue, theme, guests, blocks])

  if (!data) return <p className="muted">Calculating items from layout…</p>

  return (
    <div>
      <div className="section-header">
        <div>
          <h2>Decoration Checklist ({theme})</h2>
          <p className="muted">
            Generated from your 2D/3D layout ({data.tables_counted || 0} tables · {data.area} sqft).
          </p>
        </div>
        <span className="badge info">
          Est. {formatINR(data.estimated_cost)}
        </span>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Item Description</th>
              <th>Qty</th>
              <th style={{ textAlign: 'right' }}>Est. Cost</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((i, idx) => (
              <tr key={idx}>
                <td style={{ fontWeight: 500 }}>{i.item}</td>
                <td>
                  <span className="badge ok">{i.quantity} {i.unit}</span>
                </td>
                <td style={{ textAlign: 'right', color: 'var(--primary)', fontWeight: 600 }}>
                  {formatINR(i.cost)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan="2" style={{ textAlign: 'right', fontWeight: 600 }}>Total Estimate:</td>
              <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--success)' }}>
                {formatINR(data.estimated_cost)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  )
}
