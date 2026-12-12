import { useEffect, useMemo, useRef, useState } from 'react'
import { Stage, Layer, Rect, Circle, Line, Text, Group, Arc } from 'react-konva'
import { RotateCw, Trash2, Plus, RotateCcw, AlertTriangle, ZoomIn, ZoomOut, Maximize, Eye, Minus } from 'lucide-react'

function rectsOverlap(a, b, pad = 0.25) {
  return !(
    a.x + a.w + pad <= b.x ||
    b.x + b.w + pad <= a.x ||
    a.y + a.h + pad <= b.y ||
    b.y + b.h + pad <= a.y
  )
}

function zonePad(b) {
  if (b.name === 'Food' || b.name === 'Photo' || b.name === 'Kids Zone') return 3.5
  if (b.type === 'stage' || b.name === 'Entrance') return 2.0
  if (b.type === 'aisle') return 1.2
  return 1.5
}

function getCollisionReasons(blocks, W, L) {
  const map = new Map()
  for (let i = 0; i < blocks.length; i++) {
    const a = blocks[i]
    const reasons = []
    if (a.x < -0.05 || a.y < -0.05 || a.x + a.w > W + 0.05 || a.y + a.h > L + 0.05) {
      reasons.push('Out of bounds')
    }
    for (let j = 0; j < blocks.length; j++) {
      if (i === j) continue
      const b = blocks[j]
      const isCirculation = block => block.type === 'aisle' || ['Entrance', 'Exit'].includes(block.name)
      if (isCirculation(a) && isCirculation(b)) continue
      // Physical overlap check (tolerance -0.05 so tightly spaced 0.4ft Theatre rows never false-trigger)
      if (rectsOverlap(a, b, -0.05)) {
        reasons.push(b.name.replace(/ #\d+$/, ''))
      }
    }
    if (reasons.length > 0) {
      map.set(a.id, [...new Set(reasons)])
    }
  }
  return map
}

function findBestSpot(preset, blocks, W, L) {
  const stage = blocks.find(b => b.type === 'stage')
  const entrance = blocks.find(b => b.name === 'Entrance')
  const startY = stage ? Math.ceil(stage.y + stage.h + 2) : 2
  const endY = entrance ? Math.floor(entrance.y - preset.h - 1.5) : L - preset.h - 1.5

  const sideZones = blocks.filter(b => b.name === 'Food' || b.name === 'Photo' || b.name === 'Kids Zone')
  const leftLimit = sideZones.filter(z => z.x < W / 2).reduce((m, z) => Math.max(m, z.x + z.w + 3.5), 1.2)
  const rightLimit = sideZones.filter(z => z.x >= W / 2).reduce((m, z) => Math.min(m, z.x - 3.5), W - 1.2)
  const rearY = sideZones.reduce((m, z) => Math.max(m, z.y + z.h + 2.0), 0)
  const centerX = W / 2

  const isValid = (cand) => {
    if (cand.x < 1.0 || cand.y < startY || cand.x + cand.w > W - 1.0 || cand.y + cand.h > endY + preset.h) {
      return false
    }
    return !blocks.some(b => {
      const pad = b.type === 'furniture' ? (preset.type === 'furniture' ? 1.5 : 1.0) : zonePad(b)
      return rectsOverlap(cand, b, pad)
    })
  }

  // Collect candidate spots on a 0.5 ft grid for precision alignment
  const candidates = []
  for (let y = startY; y <= endY; y += 0.5) {
    for (let x = 1.0; x <= W - preset.w - 1.0; x += 0.5) {
      const cand = { x, y, w: preset.w, h: preset.h }
      if (!isValid(cand)) continue

      const inCore = x >= leftLimit - 0.1 && x + preset.w <= rightLimit + 0.1
      const inRear = y >= rearY
      const tier = inCore ? 0 : inRear ? 1 : 2
      const cx = x + preset.w / 2
      // Prefer existing row alignment if furniture already exists
      const alignedRow = blocks.some(b => b.type === 'furniture' && Math.abs(b.y - y) < 0.25) ? 0 : 1
      candidates.push({ x, y, tier, alignedRow, distCenter: Math.abs(cx - centerX) })
    }
  }

  if (candidates.length === 0) return null
  candidates.sort((a, b) =>
    a.tier - b.tier ||
    a.y - b.y ||
    a.alignedRow - b.alignedRow ||
    a.distCenter - b.distCenter
  )
  return { x: candidates[0].x, y: candidates[0].y }
}

function sizeForTable(kind, seats) {
  if (kind === 'Round') {
    const d = seats <= 4 ? 3.5 : seats <= 6 ? 4.5 : seats <= 8 ? 5.0 : 6.0
    return { w: d, h: d }
  }
  const len = seats <= 3 ? 3.5 : seats <= 4 ? 4.5 : seats <= 6 ? 6.0 : seats <= 8 ? 8.0 : 10.0
  return { w: len, h: 2.5 }
}

const LEGEND = [
  { label: 'Stage / Mandap', color: '#8b5cf6' },
  { label: 'Round Table', color: '#0ea5e9' },
  { label: 'Dining / Chair', color: '#22c55e' },
  { label: 'Food', color: '#f97316' },
  { label: 'Photo', color: '#ec4899' },
  { label: 'Aisle', color: '#eab308' },
]

export default function Blueprint2D({
  venue, blocks,
  onChangeBlocks, onResetLayout, onSuggestFeedback,
}) {
  const [selectedId, setSelectedId] = useState(null)
  const [zoom, setZoom] = useState(1)
  const [showClearance, setShowClearance] = useState(true)
  const containerRef = useRef(null)
  const [boxSize, setBoxSize] = useState({ w: 520, h: 460 })

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    let rafId = null
    const update = () => {
      if (rafId) cancelAnimationFrame(rafId)
      rafId = requestAnimationFrame(() => {
        const rect = el.getBoundingClientRect()
        if (rect.width > 50) {
          const nextW = Math.floor(rect.width - 16)
          setBoxSize(prev => (Math.abs(prev.w - nextW) > 6 ? { w: nextW, h: 444 } : prev))
        }
      })
    }
    update()
    const obs = new ResizeObserver(update)
    obs.observe(el)
    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      obs.disconnect()
    }
  }, [])

  const W = Math.max(10, venue.width || 30)
  const L = Math.max(10, venue.length || 40)

  const pad = 28
  const baseScale = Math.min((boxSize.w - pad * 2) / W, (boxSize.h - pad * 2) / L)
  const pxPerFt = Math.max(3, baseScale * zoom)
  const stageW = Math.round(W * pxPerFt + pad * 2)
  const stageH = Math.round(L * pxPerFt + pad * 2)

  const collisionMap = useMemo(() => getCollisionReasons(blocks, W, L), [blocks, W, L])
  const selectedBlock = blocks.find(b => b.id === selectedId) || null

  function updateBlock(id, patch) {
    onChangeBlocks(blocks.map(b => (b.id === id ? { ...b, ...patch } : b)))
  }

  function removeBlock(id) {
    onChangeBlocks(blocks.filter(b => b.id !== id))
    if (selectedId === id) setSelectedId(null)
  }

  function handleSmartAdd(preset) {
    const spot = findBestSpot(preset, blocks, W, L)
    if (!spot) {
      onSuggestFeedback?.(
        `No free space for a ${preset.w}×${preset.h} ft ${preset.name}${preset.seats ? ` (${preset.seats}p)` : ''}. Try reducing seats, removing a zone, or increasing venue size.`
      )
      return
    }
    onSuggestFeedback?.(null)
    const id = `custom-${Date.now()}`
    const newBlock = { id, x: spot.x, y: spot.y, rotation: 0, ...preset }
    onChangeBlocks([...blocks, newBlock])
    setSelectedId(id)
  }

  function changeSelectedSeats(delta) {
    if (!selectedBlock || selectedBlock.type !== 'furniture') return
    const nextSeats = Math.max(2, Math.min(12, (selectedBlock.seats || 4) + delta))
    const isRound = selectedBlock.name.includes('Round') || selectedBlock.name.includes('Cocktail')
    const dims = sizeForTable(isRound ? 'Round' : 'Dining', nextSeats)
    const isRotated = selectedBlock.h > selectedBlock.w && !isRound
    updateBlock(selectedBlock.id, {
      seats: nextSeats,
      w: isRotated ? dims.h : dims.w,
      h: isRotated ? dims.w : dims.h,
      cost: (isRound ? 150 : 100) + nextSeats * 15,
    })
  }

  const gridLines = []
  const rulerLabels = []
  const minorColor = '#f1f5f9'
  const majorColor = '#cbd5e1'
  const rulerText = '#475569'

  for (let x = 0; x <= W; x += 1) {
    const major = x % 5 === 0
    const px = pad + x * pxPerFt
    gridLines.push(
      <Line key={`vx-${x}`} points={[px, pad, px, pad + L * pxPerFt]} stroke={major ? majorColor : minorColor} strokeWidth={major ? 1 : 0.5} />
    )
    if (major && x > 0 && x < W && pxPerFt >= 5.5) {
      rulerLabels.push(<Text key={`rx-${x}`} x={px - 8} y={pad - 13} text={`${x}'`} fill={rulerText} fontSize={8.5} />)
    }
  }
  for (let y = 0; y <= L; y += 1) {
    const major = y % 5 === 0
    const py = pad + y * pxPerFt
    gridLines.push(
      <Line key={`hy-${y}`} points={[pad, py, pad + W * pxPerFt, py]} stroke={major ? majorColor : minorColor} strokeWidth={major ? 1 : 0.5} />
    )
    if (major && y > 0 && y < L && pxPerFt >= 5.5) {
      rulerLabels.push(<Text key={`ry-${y}`} x={pad - 21} y={py - 4} text={`${y}'`} fill={rulerText} fontSize={8.5} />)
    }
  }

  function renderBlockSymbol(b, bw, bh, isColliding, isSelected, stroke) {
    const labelColor = '#0f172a'

    if (b.type === 'stage') {
      const stepW = Math.min(bw * 0.35, 6 * pxPerFt)
      const stepH = Math.max(5, 1.2 * pxPerFt)
      return (
        <>
          <Rect width={bw} height={bh} fill={isColliding ? 'rgba(239,68,68,0.55)' : 'rgba(139, 92, 246, 0.25)'} stroke="#8b5cf6" strokeWidth={2} cornerRadius={4} />
          <Rect x={4} y={4} width={Math.max(4, bw - 8)} height={Math.max(4, bh - 8)} stroke="#a78bfa" strokeWidth={1} dash={[4, 3]} />
          <Rect x={(bw - stepW) / 2} y={bh - 2} width={stepW} height={stepH} fill="#a78bfa" stroke="#6d28d9" strokeWidth={1} />
          <Rect x={bw / 2 - 5} y={bh * 0.55} width={10} height={7} fill="#7c3aed" cornerRadius={2} />
          <Text x={0} y={bh * 0.24} width={bw} align="center" text={`${b.name.toUpperCase()} (${b.w}×${b.h}')`} fill={labelColor} fontSize={Math.min(11, Math.max(7.5, bw / 16))} fontStyle="bold" />
        </>
      )
    }

    if (b.type === 'aisle') {
      return (
        <>
          <Rect width={bw} height={bh} fill="rgba(234, 179, 8, 0.14)" stroke="#eab308" strokeWidth={1} dash={[6, 4]} />
          <Line points={[bw / 2, 8, bw / 2, bh - 8]} stroke="#eab308" strokeWidth={1.2} dash={[4, 4]} />
          <Text x={0} y={bh / 2 - 5} width={bw} align="center" text="AISLE" fill="#ca8a04" fontSize={8.5} fontStyle="bold" />
        </>
      )
    }

    if (b.type === 'obstacle') {
      return (
        <>
          <Rect width={bw} height={bh} fill="#64748b" stroke={stroke} strokeWidth={1.5} />
          <Line points={[0, 0, bw, bh]} stroke="#e2e8f0" strokeWidth={1.2} />
          <Line points={[bw, 0, 0, bh]} stroke="#e2e8f0" strokeWidth={1.2} />
        </>
      )
    }

    if (b.type === 'zone') {
      if (b.name === 'Entrance') {
        const doorR = Math.min(bw / 2, bh * 0.85)
        return (
          <>
            <Rect width={bw} height={bh} fill="rgba(14, 165, 233, 0.14)" stroke="#0ea5e9" strokeWidth={1.5} dash={[4, 3]} />
            <Arc x={bw / 2 - doorR} y={bh} innerRadius={0} outerRadius={doorR} angle={90} rotation={-90} stroke="#0284c7" strokeWidth={1.2} dash={[3, 2]} />
            <Arc x={bw / 2 + doorR} y={bh} innerRadius={0} outerRadius={doorR} angle={90} rotation={-180} stroke="#0284c7" strokeWidth={1.2} dash={[3, 2]} />
            <Text x={0} y={bh * 0.24} width={bw} align="center" text="ENTRANCE" fill="#0284c7" fontSize={8} fontStyle="bold" />
          </>
        )
      }
      if (b.name === 'Food') {
        const trayCount = Math.max(2, Math.floor(bh / 22))
        return (
          <>
            <Rect width={bw} height={bh} fill="rgba(249, 115, 22, 0.2)" stroke="#f97316" strokeWidth={1.6} cornerRadius={4} />
            {Array.from({ length: trayCount }).map((_, idx) => (
              <Rect key={idx} x={bw * 0.2} y={((idx + 0.5) / trayCount) * bh - 4} width={bw * 0.6} height={8} fill="#fb923c" stroke="#c2410c" strokeWidth={0.7} cornerRadius={2} />
            ))}
            <Text x={0} y={4} width={bw} align="center" text="FOOD" fill={labelColor} fontSize={8} fontStyle="bold" />
          </>
        )
      }
      if (b.name === 'Photo') {
        return (
          <>
            <Rect width={bw} height={bh} fill="rgba(236, 72, 153, 0.18)" stroke="#ec4899" strokeWidth={1.6} cornerRadius={4} />
            <Circle x={bw / 2} y={bh * 0.45} radius={Math.min(bw, bh) * 0.22} stroke="#ec4899" strokeWidth={1.4} />
            <Text x={0} y={bh * 0.72} width={bw} align="center" text="PHOTO" fill={labelColor} fontSize={8} fontStyle="bold" />
          </>
        )
      }
      return (
        <>
          <Rect width={bw} height={bh} fill={isColliding ? 'rgba(239,68,68,0.5)' : 'rgba(99, 102, 241, 0.16)'} stroke={b.color || '#818cf8'} strokeWidth={1.6} cornerRadius={4} />
          <Text x={0} y={bh / 2 - 5} width={bw} align="center" text={b.name.toUpperCase()} fill={labelColor} fontSize={Math.min(9.5, Math.max(7, bw / 9))} fontStyle="bold" />
        </>
      )
    }

    const isRound = b.name.includes('Round') || b.name.includes('Cocktail')
    if (isRound) {
      const r = Math.min(bw, bh) / 2
      const seatCount = b.seats || 8
      const chairR = Math.max(2, r * 0.18)
      const clearR = r + 1.3 * pxPerFt
      return (
        <>
          {showClearance && (
            <Circle x={bw / 2} y={bh / 2} radius={clearR} stroke="rgba(14,165,233,0.3)" strokeWidth={1} dash={[3, 3]} listening={false} />
          )}
          {Array.from({ length: seatCount }).map((_, idx) => {
            const ang = (idx / seatCount) * Math.PI * 2
            const cx = bw / 2 + Math.cos(ang) * (r + chairR * 0.9)
            const cy = bh / 2 + Math.sin(ang) * (r + chairR * 0.9)
            return <Circle key={idx} x={cx} y={cy} radius={chairR} fill="#94a3b8" stroke="#475569" strokeWidth={0.5} />
          })}
          <Circle x={bw / 2} y={bh / 2} radius={r} fill={isColliding ? 'rgba(239,68,68,0.7)' : '#38bdf8'} stroke={stroke} strokeWidth={isSelected || isColliding ? 2 : 1} />
          <Circle x={bw / 2} y={bh / 2} radius={r * 0.65} stroke="rgba(255,255,255,0.45)" strokeWidth={0.7} />
          <Text x={0} y={bh / 2 - 4.5} width={bw} align="center" text={`${seatCount}p`} fill="#0f172a" fontSize={8.5} fontStyle="bold" />
        </>
      )
    }

    if (b.seats === 1 && b.w <= 2.5 && b.h <= 2.5) {
      return (
        <>
          <Rect x={bw * 0.15} y={bh * 0.12} width={bw * 0.7} height={bh * 0.65} fill={isColliding ? '#ef4444' : '#4ade80'} stroke={stroke} strokeWidth={1} cornerRadius={3} />
          <Rect x={bw * 0.12} y={bh * 0.72} width={bw * 0.76} height={bh * 0.22} fill="#16a34a" cornerRadius={2} />
        </>
      )
    }

    const halfSeats = Math.max(1, Math.floor((b.seats || 6) / 2))
    const extraSeat = (b.seats || 6) % 2 === 1
    const isVertical = bh > bw
    return (
      <>
        {showClearance && (
          <Rect x={-pxPerFt * 0.8} y={-pxPerFt * 0.8} width={bw + pxPerFt * 1.6} height={bh + pxPerFt * 1.6} stroke="rgba(34,197,94,0.28)" strokeWidth={1} dash={[3, 3]} listening={false} />
        )}
        {Array.from({ length: halfSeats }).map((_, idx) => {
          const frac = (idx + 0.5) / halfSeats
          if (isVertical) {
            return (
              <Group key={idx}>
                <Circle x={-3} y={frac * bh} radius={2.4} fill="#94a3b8" />
                <Circle x={bw + 3} y={frac * bh} radius={2.4} fill="#94a3b8" />
              </Group>
            )
          }
          return (
            <Group key={idx}>
              <Circle x={frac * bw} y={-3} radius={2.4} fill="#94a3b8" />
              <Circle x={frac * bw} y={bh + 3} radius={2.4} fill="#94a3b8" />
            </Group>
          )
        })}
        {extraSeat && (
          <Circle x={isVertical ? bw / 2 : bw + 3} y={isVertical ? bh + 3 : bh / 2} radius={2.4} fill="#94a3b8" />
        )}
        <Rect width={bw} height={bh} fill={isColliding ? 'rgba(239,68,68,0.65)' : '#4ade80'} stroke={stroke} strokeWidth={isSelected || isColliding ? 2 : 1} cornerRadius={3} />
        {bw > 16 && bh > 10 && (
          <Text x={0} y={bh / 2 - 4.5} width={bw} align="center" text={`${b.seats || ''}p`} fill="#0f172a" fontSize={8.5} fontStyle="bold" />
        )}
      </>
    )
  }

  const selectedReasons = selectedBlock ? collisionMap.get(selectedBlock.id) : null
  const canEditSeats = selectedBlock && selectedBlock.type === 'furniture' && (selectedBlock.seats || 0) >= 2

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* Clean Studio Header Bar (Never overlaps canvas!) */}
      <div className="studio-bar">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center' }}>
          <button type="button" className="chip" onClick={() => handleSmartAdd({ name: 'Round Table', w: 5, h: 5, seats: 8, cost: 270, color: '#38bdf8', type: 'furniture' })}>
            <Plus size={12} style={{ verticalAlign: -2 }} /> Round
          </button>
          <button type="button" className="chip" onClick={() => handleSmartAdd({ name: 'Dining Table', w: 4.5, h: 2.5, seats: 4, cost: 160, color: '#4ade80', type: 'furniture' })}>
            <Plus size={12} style={{ verticalAlign: -2 }} /> Dining
          </button>
          <button type="button" className="chip" onClick={() => handleSmartAdd({ name: 'Chair', w: 2, h: 2, seats: 1, cost: 15, color: '#4ade80', type: 'furniture' })}>
            <Plus size={12} style={{ verticalAlign: -2 }} /> Chair
          </button>
          <button type="button" className="chip" onClick={() => handleSmartAdd({ name: 'Pillar', w: 2, h: 2, seats: 0, cost: 0, color: '#64748b', type: 'obstacle' })}>
            <Plus size={12} style={{ verticalAlign: -2 }} /> Pillar
          </button>
        </div>

        <div style={{ display: 'flex', gap: 4, alignItems: 'center', marginLeft: 'auto' }}>
          <button type="button" className={`chip ${showClearance ? 'active' : ''}`} onClick={() => setShowClearance(v => !v)} title="Toggle clearance rings">
            <Eye size={12} style={{ verticalAlign: -2 }} />
          </button>
          <button type="button" className="chip" onClick={() => setZoom(z => Math.max(0.8, +(z - 0.15).toFixed(2)))} title="Zoom Out">
            <ZoomOut size={12} style={{ verticalAlign: -2 }} />
          </button>
          <button type="button" className="chip" onClick={() => setZoom(1)} title="Fit to View">
            <Maximize size={12} style={{ verticalAlign: -2 }} />
          </button>
          <button type="button" className="chip" onClick={() => setZoom(z => Math.min(1.8, +(z + 0.15).toFixed(2)))} title="Zoom In">
            <ZoomIn size={12} style={{ verticalAlign: -2 }} />
          </button>
          <button type="button" className="chip" onClick={() => { onSuggestFeedback?.(null); onResetLayout() }} title="Reset Auto-Layout">
            <RotateCcw size={12} style={{ verticalAlign: -2 }} />
          </button>
        </div>
      </div>

      {/* 2D CAD Viewport (460px tall, auto-fitted with ResizeObserver) */}
      <div
        id="blueprint-2d-container"
        ref={containerRef}
        style={{
          height: '460px',
          background: 'var(--bg-input)',
          borderRadius: 12,
          border: '1px solid var(--border)',
          overflow: zoom > 1 ? 'auto' : 'hidden',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          padding: 6,
        }}
      >
        <Stage
          width={stageW}
          height={stageH}
          onMouseDown={(e) => {
            if (e.target === e.target.getStage()) setSelectedId(null)
          }}
        >
          <Layer>
            <Rect x={pad - 3} y={pad - 3} width={W * pxPerFt + 6} height={L * pxPerFt + 6} stroke="#94a3b8" strokeWidth={1} />
            <Rect x={pad} y={pad} width={W * pxPerFt} height={L * pxPerFt} fill="#ffffff" stroke="#0284c7" strokeWidth={2} />

            {gridLines}
            {rulerLabels}

            <Text x={pad} y={4} width={W * pxPerFt} align="center" text={`WIDTH: ${W} ft`} fill={rulerText} fontSize={9.5} fontStyle="bold" />
            <Text x={pad} y={pad + L * pxPerFt + 8} width={W * pxPerFt} align="center" text={`LENGTH: ${L} ft · ${(W * L).toLocaleString()} SQFT`} fill={rulerText} fontSize={9} />

            {blocks.map((b) => {
              const bx = pad + b.x * pxPerFt
              const by = pad + b.y * pxPerFt
              const bw = b.w * pxPerFt
              const bh = b.h * pxPerFt
              const isSelected = b.id === selectedId
              const isColliding = collisionMap.has(b.id)
              const stroke = isColliding ? '#ef4444' : isSelected ? '#0f172a' : 'rgba(15,23,42,0.45)'

              return (
                <Group
                  key={b.id}
                  x={bx}
                  y={by}
                  draggable
                  onClick={() => setSelectedId(b.id)}
                  onTap={() => setSelectedId(b.id)}
                  onDragEnd={(e) => {
                    const newX = Math.round(((e.target.x() - pad) / pxPerFt) * 2) / 2
                    const newY = Math.round(((e.target.y() - pad) / pxPerFt) * 2) / 2
                    updateBlock(b.id, {
                      x: Math.max(0, Math.min(W - b.w, newX)),
                      y: Math.max(0, Math.min(L - b.h, newY)),
                    })
                  }}
                >
                  {renderBlockSymbol(b, bw, bh, isColliding, isSelected, stroke)}
                </Group>
              )
            })}
          </Layer>
        </Stage>
      </div>

      {/* Legend + Selected Item Inspector */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          {LEGEND.map(item => (
            <span key={item.label} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 9, height: 9, borderRadius: 2, background: item.color, display: 'inline-block' }} />
              {item.label}
            </span>
          ))}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          {collisionMap.size > 0 && (
            <span className="badge bad">
              <AlertTriangle size={13} />
              {selectedReasons ? `Blocked: overlaps ${selectedReasons.join(', ')}` : `${collisionMap.size} item(s) overlapping`}
            </span>
          )}
          {selectedBlock && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', fontSize: '0.78rem' }}>
              <span className="muted">
                <b>{selectedBlock.name}</b> ({selectedBlock.w}×{selectedBlock.h}′)
              </span>
              {canEditSeats && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 999, padding: '2px 6px' }}>
                  <button type="button" className="help-btn" onClick={() => changeSelectedSeats(-1)} aria-label="Decrease seats"><Minus size={12} /></button>
                  <b>{selectedBlock.seats}p</b>
                  <button type="button" className="help-btn" onClick={() => changeSelectedSeats(1)} aria-label="Increase seats"><Plus size={12} /></button>
                </span>
              )}
              <button
                type="button"
                className="chip"
                onClick={() => updateBlock(selectedBlock.id, {
                  w: selectedBlock.h,
                  h: selectedBlock.w,
                  rotation: ((selectedBlock.rotation || 0) + 90) % 360,
                })}
              >
                <RotateCw size={12} style={{ verticalAlign: -2 }} /> Rotate
              </button>
              <button
                type="button"
                className="chip"
                style={{ color: 'var(--danger)', borderColor: 'var(--danger)' }}
                onClick={() => removeBlock(selectedBlock.id)}
              >
                <Trash2 size={12} style={{ verticalAlign: -2 }} /> Remove
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
