import { useState, useCallback } from 'react'
import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom'
import { useTheme } from './hooks.js'
import Navbar from './components/Navbar.jsx'
import Hero from './components/Hero.jsx'
import StatsBand from './components/StatsBand.jsx'
import Dashboard from './components/Dashboard.jsx'
import { Features, HowItWorks, CareCircle, About, Faq, Cta, Footer } from './components/Sections.jsx'
import AuthModal from './components/AuthModal.jsx'

function AppLayout() {
  const [theme, toggleTheme] = useTheme()
  const [auth, setAuth] = useState(null)
  const navigate = useNavigate()
  const close = useCallback(() => setAuth(null), [])
  const goToDashboard = useCallback(() => navigate('/dashboard'), [navigate])

  return (
    <>
      <Navbar theme={theme} toggleTheme={toggleTheme} openAuth={setAuth} />
      <Routes>
        <Route path="/" element={
          <>
            <main>
              <Hero openAuth={setAuth} openDashboard={goToDashboard} />
              <StatsBand />
              <Features />
              <HowItWorks />
              <CareCircle openAuth={setAuth} />
              <About />
              <Faq />
              <Cta openAuth={setAuth} />
            </main>
            <Footer />
          </>
        } />
        <Route path="/dashboard" element={<main className="dashboard-page"><Dashboard /></main>} />
        <Route path="*" element={<main className="not-found wrap"><h2>Page not found</h2><a className="btn primary" href="/">Back to home</a></main>} />
      </Routes>
      {auth && <AuthModal mode={auth} setMode={setAuth} onClose={close} />}
    </>
  )
}

export default function App() {
  return <BrowserRouter><AppLayout /></BrowserRouter>
}
