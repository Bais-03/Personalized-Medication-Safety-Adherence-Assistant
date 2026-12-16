import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ShieldCheck, Moon, Sun, Menu, X } from 'lucide-react'

const LANDING_LINKS = [
  ['Features', '#features'], ['How it works', '#how'],
  ['Care Circle', '#circle'], ['About', '#about'], ['FAQ', '#faq'],
]

export default function Navbar({ theme, toggleTheme, openAuth }) {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const location = useLocation()
  const isDashboard = location.pathname === '/dashboard'

  useEffect(() => {
    const f = () => setScrolled(window.scrollY > 12)
    f()
    window.addEventListener('scroll', f, { passive: true })
    return () => window.removeEventListener('scroll', f)
  }, [location.pathname])

  const closeMenu = () => setOpen(false)

  return (
    <header className={`nav ${scrolled ? 'scrolled' : ''}`}>
      <div className="wrap nav-in">
        <Link className="brand" to="/" onClick={closeMenu} aria-label="Medication safety home">
          <span className="brand-mark"><ShieldCheck size={20} strokeWidth={2.2} /></span>
          <span className="brand-txt"><small>Personalized</small><b>Medication Safety <i>&amp;</i> Adherence</b></span>
        </Link>
        <nav className={`links ${open ? 'open' : ''}`} aria-label="Primary">
          {isDashboard ? (
            <>
              <Link to="/" onClick={closeMenu}>Home</Link>
              <Link className="nav-current" to="/dashboard" onClick={closeMenu}>Live Dashboard</Link>
            </>
          ) : (
            <>
              <Link to="/dashboard" onClick={closeMenu}>Live Dashboard</Link>
              {LANDING_LINKS.map(([label, href]) => <a key={href} href={href} onClick={closeMenu}>{label}</a>)}
            </>
          )}
          <button className="btn ghost sm only-m" onClick={() => { closeMenu(); openAuth('login') }}>Log in</button>
        </nav>
        <button className="icon-btn" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <button className="btn ghost sm hide-m" onClick={() => openAuth('login')}>Log in</button>
        <button className="btn primary sm" onClick={() => openAuth('signup')}>Sign up</button>
        <button className="icon-btn only-m" onClick={() => setOpen((o) => !o)} aria-label="Menu" aria-expanded={open}>
          {open ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>
    </header>
  )
}
