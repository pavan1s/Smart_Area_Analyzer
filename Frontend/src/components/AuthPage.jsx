import { useState } from 'react'
import { api } from '../api'
import { LayoutDashboard, Lock, Mail, User, Eye, EyeOff, AlertCircle } from 'lucide-react'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function AuthPage({ onLogin }) {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  function validate() {
    const errs = {}
    if (mode === 'signup' && !name.trim()) {
      errs.name = 'Full name is required.'
    }
    if (!email.trim()) {
      errs.email = 'Email address is required.'
    } else if (!EMAIL_RE.test(email.trim())) {
      errs.email = 'Enter a valid email address.'
    }
    if (!password) {
      errs.password = 'Password is required.'
    } else if (password.length < 6) {
      errs.password = 'Password must be at least 6 characters.'
    }
    setFieldErrors(errs)
    return Object.keys(errs).length === 0
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!validate()) return
    setError(null)
    setBusy(true)
    try {
      if (mode === 'signup') {
        await api.signup(email.trim(), name.trim(), password)
      }
      const data = await api.login(email.trim(), password)
      onLogin(data)
    } catch (err) {
      setError(err.message || 'Sign in failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  function switchMode(next) {
    setMode(next)
    setError(null)
    setFieldErrors({})
  }

  return (
    <div className="auth-split">
      {/* ─── LEFT LOCAL IMAGE PANEL (CLEAN, NO EXTRA TEXT) ─── */}
      <div className="auth-hero-image">
        <div className="auth-brand-pill">
          <LayoutDashboard size={18} />
          <span>SmartVenue</span>
        </div>
      </div>

      {/* ─── RIGHT CLEAN AUTH FORM ─── */}
      <div className="auth-form-pane">
        <div className="auth-form-inner">
          <div className="auth-mobile-brand">
            <div className="sidebar-logo-icon">
              <LayoutDashboard size={18} />
            </div>
            <span>SmartVenue</span>
          </div>

          <h2 style={{ fontSize: '1.55rem', marginBottom: 6 }}>
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h2>
          <p className="muted" style={{ marginBottom: 24 }}>
            {mode === 'login'
              ? 'Sign in to continue to your workspace.'
              : 'Register to start planning your event spaces.'}
          </p>

          <div className="segmented" style={{ width: '100%', marginBottom: 24 }}>
            <button
              type="button"
              style={{ flex: 1, justifyContent: 'center', padding: '9px 12px' }}
              className={mode === 'login' ? 'active' : ''}
              onClick={() => switchMode('login')}
            >
              Login
            </button>
            <button
              type="button"
              style={{ flex: 1, justifyContent: 'center', padding: '9px 12px' }}
              className={mode === 'signup' ? 'active' : ''}
              onClick={() => switchMode('signup')}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            {mode === 'signup' && (
              <label style={{ marginBottom: 14 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><User size={14} /> Full Name</span>
                <input
                  type="text"
                  value={name}
                  placeholder="e.g., Rahul Sharma"
                  onChange={e => { setName(e.target.value); setFieldErrors(f => ({ ...f, name: null })) }}
                />
                {fieldErrors.name && <span style={{ color: 'var(--danger)', fontSize: '0.78rem' }}>{fieldErrors.name}</span>}
              </label>
            )}

            <label style={{ marginBottom: 14 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Mail size={14} /> Email Address</span>
              <input
                type="email"
                value={email}
                placeholder="you@example.com"
                onChange={e => { setEmail(e.target.value); setFieldErrors(f => ({ ...f, email: null })) }}
              />
              {fieldErrors.email && <span style={{ color: 'var(--danger)', fontSize: '0.78rem' }}>{fieldErrors.email}</span>}
            </label>

            <label style={{ marginBottom: 20 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Lock size={14} /> Password</span>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  placeholder="Minimum 6 characters"
                  style={{ paddingRight: '40px' }}
                  onChange={e => { setPassword(e.target.value); setFieldErrors(f => ({ ...f, password: null })) }}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(s => !s)}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex' }}
                >
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {fieldErrors.password && <span style={{ color: 'var(--danger)', fontSize: '0.78rem' }}>{fieldErrors.password}</span>}
            </label>

            {error && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--danger)', fontSize: '0.82rem', marginBottom: 16, padding: '8px 10px', background: 'var(--danger-bg)', border: '1px solid var(--danger)', borderRadius: 8 }}>
                <AlertCircle size={15} style={{ flexShrink: 0 }} />
                <span>{error}</span>
              </div>
            )}

            <button type="submit" className="btn" disabled={busy} style={{ width: '100%', justifyContent: 'center', padding: '11px 16px' }}>
              {busy ? 'Processing…' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
