import { useEffect, useRef, useState } from 'react'
import { Sparkles, Search, Download, RefreshCw, Image as ImageIcon, CheckCircle2, AlertTriangle } from 'lucide-react'
import HelpTip from './HelpTip'
import { api } from '../api'

export default function DecorationGallery({ venue, theme, seating, guests, blocks = [], layoutLoading = false }) {
  const [open, setOpen] = useState(false)
  const [styles, setStyles] = useState([])
  const [selected, setSelected] = useState(null)
  const [search, setSearch] = useState('')
  const [image, setImage] = useState(null)
  const [loading, setLoading] = useState(false)
  const [loadingStyles, setLoadingStyles] = useState(false)
  const [error, setError] = useState('')
  const [catalogError, setCatalogError] = useState('')
  const [retry, setRetry] = useState(0)
  const [brief, setBrief] = useState('')
  const [plan, setPlan] = useState(null)
  const [checking, setChecking] = useState(false)
  const busy = useRef(false)
  const revision = useRef(0)

  const layoutKey = JSON.stringify({ venue, theme, seating, guests, blocks, layoutLoading, brief, selected: selected?.id })

  useEffect(() => {
    revision.current += 1
    setImage(null)
    setError('')
    return () => { revision.current += 1 }
  }, [layoutKey])

  useEffect(() => {
    if (!open) return
    let ignore = false
    setPlan(null)
    setCatalogError('')
    setLoadingStyles(true)
    setChecking(true)
    const timer = setTimeout(() => {
      api.decorationPlan({
        ...venue, theme, seating, guests, blocks, style_id: selected?.id, brief,
      }).then(data => {
        if (!ignore) {
          setStyles(data.styles)
          setPlan(data)
          if (selected && !data.styles.some(s => s.id === selected.id)) setSelected(null)
        }
      }).catch(e => { if (!ignore) setCatalogError(e.message) })
        .finally(() => { if (!ignore) { setLoadingStyles(false); setChecking(false) } })
    }, 300)
    return () => { ignore = true; clearTimeout(timer) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layoutKey, open, retry])

  async function generate(style) {
    if (busy.current || layoutLoading || !blocks.length || checking || !plan?.valid || !style) return
    busy.current = true
    const current = revision.current
    setSelected(style)
    setLoading(true)
    setError('')
    setImage(null)
    try {
      const result = await api.decorationImage({
        ...venue, theme, seating, guests, blocks, style_id: style.id, brief,
      })
      if (revision.current === current) setImage(result)
    } catch (e) {
      if (revision.current === current) setError(e.message)
    } finally { busy.current = false; setLoading(false) }
  }

  const visible = styles.filter(s => `${s.name} ${s.description}`.toLowerCase().includes(search.toLowerCase()))
  const disabled = loading || layoutLoading || !blocks.length || checking || !plan?.valid
  const extension = image?.image.startsWith('data:image/jpeg') ? 'jpg' : image?.image.startsWith('data:image/webp') ? 'webp' : 'png'

  return (
    <section className="design-inspiration">
      {/* ─── SECTION HEADER ─── */}
      <div className="section-header" style={{ marginBottom: open ? 16 : 0 }}>
        <div>
          <h2>
            AI Decoration Studio
            <HelpTip text="Generates a styled 3D isometric concept directly from your validated 2D floor plan, zones, seating, and chosen color palette." />
          </h2>
          <p className="muted">Generate a theme-styled isometric concept from your validated 2D floor plan.</p>
        </div>
        <button
          type="button"
          className={`btn ${open ? 'secondary' : ''}`}
          aria-expanded={open}
          aria-controls="sample-design-workspace"
          onClick={() => setOpen(v => !v)}
        >
          <Sparkles size={15} /> {open ? 'Hide Decoration Studio' : 'Open Decoration Studio'}
        </button>
      </div>

      {open && (
        <div id="sample-design-workspace">
          {/* ─── CONTEXT & VALIDATION PILL STRIP ─── */}
          <div className="design-context">
            <span className="badge info">{theme}</span>
            <span className="chip" style={{ cursor: 'default' }}>{seating}</span>
            <span className="chip" style={{ cursor: 'default' }}>{venue.width} × {venue.length} ft</span>
            <span className="chip" style={{ cursor: 'default' }}>{blocks.length} mapped objects</span>

            <span
              role="status"
              className={`badge ${checking || layoutLoading ? 'warn' : plan?.valid ? 'ok' : 'bad'}`}
              style={{ marginLeft: 'auto' }}
            >
              {checking || layoutLoading ? (
                'Checking layout…'
              ) : plan?.valid ? (
                <><CheckCircle2 size={13} /> Layout Ready · {plan.mapped_seats} seats</>
              ) : (
                <><AlertTriangle size={13} /> Fix 2D layout first</>
              )}
            </span>
          </div>

          {(plan?.issues?.length > 0 || plan?.warnings?.length > 0) && (
            <div className="design-validation">
              {plan?.issues?.length > 0 && (
                <ul className="err" style={{ marginTop: 0 }}>
                  {plan.issues.map((issue, i) => <li key={i}>{issue}</li>)}
                </ul>
              )}
              {plan?.warnings?.length > 0 && (
                <ul className="muted" style={{ marginTop: 4 }}>
                  {plan.warnings.map((issue, i) => <li key={i}>{issue}</li>)}
                </ul>
              )}
            </div>
          )}

          {/* ─── DESIGN PREFERENCES BAR ─── */}
          <div className="design-source">
            <label style={{ margin: 0 }}>
              Design Preferences (Optional)
              <textarea
                value={brief}
                maxLength={1200}
                disabled={loading}
                onChange={e => setBrief(e.target.value)}
                placeholder="E.g. warm evening light, ivory chair sashes, floral backdrop, gold accents…"
              />
            </label>
          </div>

          {/* ─── STYLE PICKER + PREVIEW STUDIO GRID ─── */}
          <div className="design-workspace">
            <div className="design-picker">
              <div className="design-search">
                <Search size={15} color="var(--text-muted)" />
                <input
                  aria-label="Search design ideas"
                  placeholder="Search colors or styles…"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>

              <p className="muted" style={{ fontSize: '0.8rem', margin: '10px 0 8px' }}>
                {loadingStyles ? 'Adapting ideas to your layout…' : `${visible.length} styles available`}
              </p>

              {catalogError && (
                <div role="alert" style={{ marginBottom: 10 }}>
                  <p className="err">{catalogError}</p>
                  <button type="button" className="btn secondary" style={{ marginTop: 6 }} onClick={() => setRetry(v => v + 1)}>
                    Retry
                  </button>
                </div>
              )}

              <div className="design-ideas" role="group" aria-label={`${theme} sample design ideas`}>
                {visible.map((style, index) => (
                  <button
                    type="button"
                    key={style.id}
                    className={`design-idea ${selected?.id === style.id ? 'is-selected' : ''}`}
                    disabled={loading}
                    aria-pressed={selected?.id === style.id}
                    onClick={() => setSelected(style)}
                  >
                    <span className="design-number">{String(index + 1).padStart(2, '0')}</span>
                    <span>
                      <strong style={{ fontSize: '0.88rem' }}>{style.name}</strong>
                      <span className="design-description">{style.description}</span>
                    </span>
                  </button>
                ))}
              </div>

              {!loadingStyles && !catalogError && !visible.length && (
                <p className="muted" style={{ marginTop: 10 }}>No matching styles. Try another keyword.</p>
              )}

              {selected && (
                <div className="design-prompt">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                    <strong style={{ fontSize: '0.92rem' }}>{selected.name}</strong>
                    <button
                      type="button"
                      className="btn"
                      disabled={disabled || !plan?.prompt}
                      onClick={() => generate(selected)}
                    >
                      <Sparkles size={15} /> {loading ? 'Generating…' : 'Generate Sample'}
                    </button>
                  </div>
                  <details>
                    <summary className="muted" style={{ fontSize: '0.8rem' }}>Review dynamic prompt</summary>
                    <pre>{plan?.prompt || 'Select a valid layout to build the prompt.'}</pre>
                  </details>
                </div>
              )}
            </div>

            <div className="design-preview" aria-busy={loading}>
              {image ? (
                <figure>
                  <img
                    src={image.image}
                    alt={`${image.name}: isometric sample with ${seating} seating`}
                  />
                  <figcaption>
                    <div>
                      <strong>{image.name}</strong>
                      <span className="muted" style={{ display: 'block', fontSize: '0.78rem' }}>
                        Isometric Concept · {theme} · {seating}
                      </span>
                    </div>
                    <div className="design-actions">
                      <a className="btn secondary" href={image.image} download={`decoration-${selected?.id}.${extension}`}>
                        <Download size={14} /> Download
                      </a>
                      <button type="button" className="btn" disabled={disabled} onClick={() => generate(selected)}>
                        <RefreshCw size={14} /> Regenerate
                      </button>
                    </div>
                  </figcaption>
                </figure>
              ) : (
                <div className="design-empty">
                  {loading ? <Sparkles size={38} className="design-pulse" /> : <ImageIcon size={40} />}
                  <h3>{loading ? `Creating ${selected?.name}…` : 'Select a Style to Preview'}</h3>
                  <p className="muted">
                    {loading
                      ? 'Generating your isometric venue concept…'
                      : layoutLoading
                        ? 'Updating your layout…'
                        : !blocks.length
                          ? 'Create a 2D layout to start exploring designs.'
                          : 'Pick a style on the left and click Generate Sample.'}
                  </p>
                </div>
              )}
              {error && (
                <div role="alert" className="design-error">
                  <p className="err">{error}</p>
                  <button type="button" className="btn secondary" style={{ marginTop: 8 }} disabled={disabled || !selected} onClick={() => generate(selected)}>
                    Try Again
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
