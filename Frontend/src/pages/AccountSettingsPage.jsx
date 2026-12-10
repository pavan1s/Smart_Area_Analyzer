import { ShieldCheck } from 'lucide-react'

export default function AccountSettingsPage({ user, unit, setUnit }) {
  return (
    <div className="grid-2">
      <section className="glass-panel">
        <div className="section-header">
          <div>
            <h2>Profile Details</h2>
            <p className="muted">Your account identity and access level.</p>
          </div>
          {user.role === 'admin' && (
            <span className="badge info"><ShieldCheck size={13} /> Admin Access</span>
          )}
        </div>
        <div className="form-grid">
          <label>
            Full Name
            <input type="text" value={user.name} disabled />
          </label>
          <label>
            Email Address
            <input type="email" value={user.email} disabled />
          </label>
        </div>
      </section>

      <section className="glass-panel">
        <div className="section-header">
          <div>
            <h2>Workspace Preferences</h2>
            <p className="muted">Choose how area measurements are displayed across the app.</p>
          </div>
        </div>
        <p className="muted" style={{ marginBottom: 8 }}>Measurement Units</p>
        <div className="segmented">
          <button type="button" className={unit === 'ft' ? 'active' : ''} onClick={() => setUnit('ft')}>
            Feet &amp; Sqft (ft)
          </button>
          <button type="button" className={unit === 'm' ? 'active' : ''} onClick={() => setUnit('m')}>
            Meters &amp; Sq. Meters (m²)
          </button>
        </div>
      </section>
    </div>
  )
}
