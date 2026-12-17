
import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Pill,
  History,
  Users,
  ChartColumn,
  Menu,
  X,
  ChevronDown,
  BookOpen,
  Info,
  LogOut,
  Sun,
  Moon,
  ShieldCheck
} from 'lucide-react'

export default function AppNavbar({ theme, toggleTheme, onLogout }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const navigate = useNavigate()

  const mainLinks = [
    {
      label: 'Overview',
      path: '/dashboard',
      icon: LayoutDashboard,
      end: true
    },
    {
      label: 'Medications',
      path: '/dashboard/medications',
      icon: Pill
    },
    {
      label: 'Dose History',
      path: '/dashboard/dose-history',
      icon: History
    },
    {
      label: 'Caregivers',
      path: '/dashboard/caregivers',
      icon: Users
    },
    {
      label: 'Reports',
      path: '/dashboard/reports',
      icon: ChartColumn
    }
  ]

  const moreLinks = [
    {
      label: 'Workflow Guide',
      path: '/dashboard/workflow',
      icon: BookOpen
    },
    {
      label: 'About & Safety',
      path: '/dashboard/about',
      icon: Info
    }
  ]

  const closeMenus = () => {
    setMobileOpen(false)
    setMoreOpen(false)
  }

  const logout = () => {
    closeMenus()
    onLogout()
  }

  const linkClass = ({ isActive }) =>
    `app-nav-link ${isActive ? 'active' : ''}`

  return (
    <header className="app-navbar">

      <div className="app-navbar-inner">

        {/* Brand */}
        <button
          className="app-brand"
          onClick={() => {
            closeMenus()
            navigate('/dashboard')
          }}
          aria-label="Go to overview"
        >
          <span className="app-brand-icon">
            <ShieldCheck size={23} />
          </span>

          <span>
            Medi<span>Safe</span>
          </span>
        </button>

        {/* Desktop navigation */}
        <nav className="app-nav-links">

          {mainLinks.map((link) => {
            const Icon = link.icon

            return (
              <NavLink
                key={link.path}
                to={link.path}
                end={link.end}
                className={linkClass}
                onClick={closeMenus}
              >
                <Icon size={16} />
                <span>{link.label}</span>
              </NavLink>
            )
          })}

          {/* More dropdown */}
          <div className="app-more-wrapper">

            <button
              className={`app-nav-link app-more-button ${
                moreOpen ? 'active' : ''
              }`}
              onClick={() => setMoreOpen(!moreOpen)}
              aria-expanded={moreOpen}
            >
              <Menu size={16} />
              <span>More</span>
              <ChevronDown
                size={14}
                className={moreOpen ? 'app-chevron-open' : ''}
              />
            </button>

            {moreOpen && (
              <div className="app-more-dropdown">

                {moreLinks.map((link) => {
                  const Icon = link.icon

                  return (
                    <NavLink
                      key={link.path}
                      to={link.path}
                      className={linkClass}
                      onClick={closeMenus}
                    >
                      <Icon size={17} />
                      <span>{link.label}</span>
                    </NavLink>
                  )
                })}

              </div>
            )}

          </div>

        </nav>

        {/* Right-side actions */}
        <div className="app-navbar-actions">

          <button
            className="app-theme-button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            title="Toggle theme"
          >
            {theme === 'dark' ? (
              <Sun size={19} />
            ) : (
              <Moon size={19} />
            )}
          </button>

          <button
            className="app-logout-button"
            onClick={logout}
          >
            <LogOut size={16} />
            <span>Logout</span>
          </button>

          {/* Mobile menu button */}
          <button
            className="app-mobile-menu-button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>

        </div>

      </div>

      {/* Mobile navigation */}
      {mobileOpen && (
        <div className="app-mobile-menu">

          {[...mainLinks, ...moreLinks].map((link) => {
            const Icon = link.icon

            return (
              <NavLink
                key={link.path}
                to={link.path}
                end={link.end}
                className={linkClass}
                onClick={closeMenus}
              >
                <Icon size={18} />
                <span>{link.label}</span>
              </NavLink>
            )
          })}

          <button
            className="app-mobile-logout"
            onClick={logout}
          >
            <LogOut size={17} />
            Logout
          </button>

        </div>
      )}

    </header>
  )
}
