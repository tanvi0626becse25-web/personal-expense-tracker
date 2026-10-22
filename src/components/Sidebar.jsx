import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import ThemeToggle from './ThemeToggle.jsx'
import {
  dismissNotification,
  getBudget,
  getNotifications,
  getSubscriptions,
  getTransactions,
  logoutUser,
  markAllNotificationsRead,
  refreshSystemNotifications,
  updateNotification,
} from '../utils/storage.js'

function Sidebar({ user }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState(() => getNotifications())
  const [showNotifications, setShowNotifications] = useState(false)

  const links = [
    { path: '/dashboard', label: 'Dashboard', icon: '▦' },
    { path: '/transactions', label: 'Transactions', icon: '↔' },
    { path: '/analytics', label: 'Analytics', icon: '◒' },
    { path: '/calendar', label: 'Calendar', icon: '▦' },
    { path: '/subscriptions', label: 'Subscriptions', icon: '↻' },
    { path: '/comparison', label: 'Compare', icon: '⇄' },
    { path: '/split', label: 'Split', icon: '÷' },
  ]

  useEffect(() => {
    const syncNotifications = () => {
      refreshSystemNotifications(getTransactions(), getBudget(), getSubscriptions())
      setNotifications(getNotifications())
    }
    syncNotifications()
    window.addEventListener('ledgerly:notifications', syncNotifications)
    window.addEventListener('ledgerly:subscriptions', syncNotifications)
    window.addEventListener('storage', syncNotifications)
    const interval = window.setInterval(syncNotifications, 60_000)
    return () => {
      window.removeEventListener('ledgerly:notifications', syncNotifications)
      window.removeEventListener('ledgerly:subscriptions', syncNotifications)
      window.removeEventListener('storage', syncNotifications)
      window.clearInterval(interval)
    }
  }, [])

  function markRead(id) {
    setNotifications(updateNotification(id, { read: true }))
  }

  function dismiss(id) {
    setNotifications(dismissNotification(id))
  }

  function handleLogout() {
    logoutUser()
    navigate('/login')
  }

  return (
    <aside className="app-sidebar">
      <Link to="/" className="brand sidebar-brand">
        <span className="brand-mark">₹</span>
        <span>Ledgerly</span>
      </Link>

      <div className="sidebar-section-label">Overview</div>
      <ul className="app-nav">
        {links.map((link) => (
          <li key={link.path}>
            <Link to={link.path} className={location.pathname === link.path ? 'active' : ''}>
              <span className="nav-icon">{link.icon}</span>
              <span>{link.label}</span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="sidebar-tools">
        <ThemeToggle className="sidebar-tool-button" />
        <div className="notification-wrap">
          <button
            className="sidebar-tool-button notification-trigger"
            onClick={() => setShowNotifications((open) => !open)}
            aria-expanded={showNotifications}
            aria-label={`Notifications, ${notifications.filter((item) => !item.read).length} unread`}
          >
            <span aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></svg></span>
            <span>Notifications</span>
            {notifications.some((item) => !item.read) && (
              <span className="notification-count">{notifications.filter((item) => !item.read).length}</span>
            )}
          </button>
          {showNotifications && (
            <section className="notification-panel" aria-label="Notification centre">
              <div className="notification-panel-head">
                <div><strong>Notifications</strong><span>{notifications.filter((item) => !item.read).length} unread</span></div>
                <button className="notification-mark-all" onClick={() => setNotifications(markAllNotificationsRead())}>Mark all read</button>
              </div>
              <div className="notification-list">
                {notifications.length === 0 ? (
                  <div className="notification-empty">You’re all caught up.</div>
                ) : notifications.map((item) => (
                  <article className={`notification-item ${item.read ? 'is-read' : ''}`} key={item.id}>
                    <button className="notification-copy" onClick={() => markRead(item.id)}>
                      <span className={`notification-kind ${item.kind || 'activity'}`} aria-hidden="true">
                        {item.kind === 'renewal' ? '↻' : item.kind === 'budget' ? '!' : '•'}
                      </span>
                      <span><strong>{item.title}</strong><small>{item.message}</small><time>{new Date(item.createdAt).toLocaleString()}</time></span>
                    </button>
                    <button className="notification-dismiss" onClick={() => dismiss(item.id)} aria-label={`Dismiss ${item.title}`}>×</button>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      <div className="sidebar-note">
        <span className="sidebar-note-mark">₹</span>
        <div>
          <strong>Stay on track</strong>
          <span>Small entries make better insights.</span>
        </div>
      </div>

      <div className="sidebar-user">
        <div className="user-avatar">{(user?.fullName || 'G').charAt(0).toUpperCase()}</div>
        <div className="sidebar-user-info">
          <div className="name">{user?.fullName || 'Guest User'}</div>
          <div className="email">{user?.email || 'guest@ledgerly.app'}</div>
        </div>
        <button className="sidebar-logout" onClick={handleLogout} title="Logout" aria-label="Logout">↗</button>
      </div>
    </aside>
  )
}

export default Sidebar
