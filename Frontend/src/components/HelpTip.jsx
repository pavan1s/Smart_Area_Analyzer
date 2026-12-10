import { useState } from 'react'
import { HelpCircle } from 'lucide-react'

export default function HelpTip({ text, align = 'left' }) {
  const [open, setOpen] = useState(false)

  return (
    <span
      className="help-wrap"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        className={`help-btn ${open ? 'active' : ''}`}
        onClick={() => setOpen(v => !v)}
        aria-label="Help"
      >
        <HelpCircle size={16} />
      </button>
      {open && (
        <span
          className="help-popover"
          style={align === 'right' ? { left: 'auto', right: 0 } : undefined}
        >
          {text}
        </span>
      )}
    </span>
  )
}
