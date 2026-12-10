import { useState } from 'react'
import {
  LayoutDashboard, LogOut, User, PanelLeftClose, PanelLeftOpen
} from 'lucide-react'

export default function Sidebar({
  navItems,
  activeSlug,
  onNavigate,
  collapsed,
  onToggleCollapse,
  user,
  onLogout,
}) {
  const [logoHover, setLogoHover] = useState(false)

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-top">
        {collapsed ? (
          <button
            type="button"
            className="sidebar-logo-btn"
            onMouseEnter={() => setLogoHover(true)}
            onMouseLeave={() => setLogoHover(false)}
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            data-tooltip="Expand sidebar"
          >
            <div className="sidebar-logo-icon">
              {logoHover ? <PanelLeftOpen size={18} /> : <LayoutDashboard size={18} />}
            </div>
          </button>
        ) : (
          <>
            <div className="sidebar-logo">
              <div className="sidebar-logo-icon">
                <LayoutDashboard size={18} />
              </div>
              <span>SmartVenue</span>
            </div>
            <button
              type="button"
              className="sidebar-toggle-btn"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
            >
              <PanelLeftClose size={16} />
            </button>
          </>
        )}
      </div>

      <nav className="sidebar-nav">
        {navItems.map(({ slug, label, icon: Icon }) => (
          <a
            key={slug}
            href={slug}
            data-tooltip={collapsed ? label : undefined}
            className={`nav-item ${activeSlug === slug ? 'active' : ''}`}
            onClick={(e) => {
              e.preventDefault()
              onNavigate(slug)
            }}
          >
            <Icon size={18} style={{ flexShrink: 0 }} />
            {!collapsed && <span>{label}</span>}
          </a>
        ))}
      </nav>

      <div className="sidebar-footer">
        {!collapsed ? (
          <div className="sidebar-user-row">
            <div className="sidebar-avatar">
              <User size={16} />
            </div>
            <div className="sidebar-user-meta">
              <div className="sidebar-user-name">
                <span>{user.name}</span>
                {user.role === 'admin' && (
                  <span className="badge info" style={{ fontSize: '0.6rem', padding: '1px 5px' }}>ADMIN</span>
                )}
              </div>
              <div className="sidebar-user-email">{user.email}</div>
            </div>
            <button
              type="button"
              className="sidebar-icon-btn danger"
              onClick={onLogout}
              aria-label="Sign out"
              data-tooltip="Sign Out"
            >
              <LogOut size={15} />
            </button>
          </div>
        ) : (
          <div className="sidebar-footer-collapsed">
            <div className="sidebar-avatar" data-tooltip={`${user.name} (${user.role === 'admin' ? 'Admin' : 'User'})`}>
              <User size={16} />
            </div>
            <button
              type="button"
              className="sidebar-icon-btn danger"
              onClick={onLogout}
              aria-label="Sign out"
              data-tooltip="Sign Out"
            >
              <LogOut size={15} />
            </button>
          </div>
        )}
      </div>
    </aside>
  )
}
