import { useEffect, useState } from 'react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'
import { Sparkles } from 'lucide-react'
import HelpTip from './HelpTip'
import { api } from '../api'
import { formatINR } from '../utils/formatCurrency'

const COLORS = ['#38bdf8', '#4ade80', '#a78bfa', '#facc15', '#fb923c', '#f472b6']

function toSplitObject(src) {
  return {
    seating: Math.round(src?.seating ?? 0),
    stage: Math.round(src?.stage ?? 0),
    decoration: Math.round(src?.decoration ?? 0),
    food: Math.round(src?.food ?? 0),
    lighting: Math.round(src?.lighting ?? 0),
    misc: Math.round(src?.misc ?? 0),
  }
}

export default function BudgetDistributor({ budget, syncedSplit, syncedAmounts }) {
  const [split, setSplit] = useState(() => toSplitObject(syncedSplit))
  const [customEdited, setCustomEdited] = useState(false)
  const [data, setData] = useState(null)

  // Automatically sync with the live 2D/3D plan unless user manually customized sliders
  useEffect(() => {
    if (syncedSplit && !customEdited) {
      setSplit(toSplitObject(syncedSplit))
    }
  }, [syncedSplit, customEdited])

  useEffect(() => {
    const totalPct = Object.values(split).reduce((a, b) => a + b, 0)
    if (totalPct <= 0) return
    api.budget(budget, split).then(setData).catch(console.error)
  }, [budget, split])

  function setPct(key, value) {
    setCustomEdited(true)
    setSplit(prev => ({ ...prev, [key]: Math.max(0, Math.min(100, Number(value))) }))
  }

  function resetToLivePlan() {
    setCustomEdited(false)
    if (syncedSplit) setSplit(toSplitObject(syncedSplit))
  }

  const sum = Object.values(split).reduce((a, b) => a + b, 0)
  const chartData = Object.keys(split).map((k, idx) => ({
    name: k.charAt(0).toUpperCase() + k.slice(1),
    value: !customEdited && syncedAmounts ? (syncedAmounts[k] || 0) : (data?.breakdown[k]?.amount || 0),
    color: COLORS[idx % COLORS.length],
  }))

  return (
    <div>
      <div className="section-header">
        <div>
          <h2>
            Budget Distributor
            <HelpTip text="Automatically calculated from the actual furniture, stage, food, and décor in your 2D/3D plan. Drag sliders to fine-tune." />
          </h2>
          <p className="muted">
            {customEdited ? 'Custom manual split' : 'Live-synced from your 2D/3D floor plan'} · Budget: <b>{formatINR(budget)}</b>
          </p>
        </div>
        <span className={`badge ${sum <= 100 ? 'ok' : 'bad'}`}>
          Allocated: {sum}%
        </span>
      </div>

      <div style={{ width: '100%', height: 210, marginBottom: 14 }}>
        <ResponsiveContainer>
          <PieChart>
            <Pie data={chartData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={84} paddingAngle={3}>
              {chartData.map(entry => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-main)' }}
              formatter={(v) => formatINR(v)}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Category</th><th>Share</th><th style={{ textAlign: 'right' }}>Amount</th></tr>
          </thead>
          <tbody>
            {Object.keys(split).map((k, idx) => {
              const displayAmt = !customEdited && syncedAmounts
                ? (syncedAmounts[k] || 0)
                : (data?.breakdown[k]?.amount || 0)
              return (
                <tr key={k}>
                  <td style={{ textTransform: 'capitalize', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ width: 10, height: 10, borderRadius: '50%', background: COLORS[idx % COLORS.length], display: 'inline-block' }} />
                    {k}
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={split[k]}
                        onChange={e => setPct(k, e.target.value)}
                        style={{ maxWidth: 110 }}
                      />
                      <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', minWidth: 34 }}>{split[k]}%</span>
                    </div>
                  </td>
                  <td style={{ textAlign: 'right', fontWeight: 600 }}>
                    {formatINR(displayAmt)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {customEdited && syncedSplit && (
        <button type="button" className="btn" style={{ marginTop: 14 }} onClick={resetToLivePlan}>
          <Sparkles size={14} /> Re-Sync to 2D/3D Plan
        </button>
      )}
    </div>
  )
}
