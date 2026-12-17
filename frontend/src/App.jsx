
import { useState, useCallback } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  Outlet,
  useNavigate
} from 'react-router-dom'

import { useTheme } from './hooks.js'

import Navbar from './components/Navbar.jsx'
import AppNavbar from './components/AppNavbar.jsx'

import Hero from './components/Hero.jsx'
import StatsBand from './components/StatsBand.jsx'
import Dashboard from './components/Dashboard.jsx'

import {
  Features,
  HowItWorks,
  CareCircle,
  About,
  Faq,
  Cta,
  Footer
} from './components/Sections.jsx'

import AuthModal from './components/AuthModal.jsx'

import MedicationManager from './components/MedicationManager.jsx'
import DoseHistory from './components/DoseHistory.jsx'
import CaregiverManager from './components/CaregiverManager.jsx'
import PatientReports from './components/PatientReports.jsx'
import WorkflowGuide from './components/WorkflowGuide.jsx'
import PrototypeInfo from './components/PrototypeInfo.jsx'


// Logged-in application layout
function DashboardLayout({ theme, toggleTheme }) {
  const navigate = useNavigate()

  const handleLogout = () => {
    navigate('/')
  }

  return (
    <>
      <AppNavbar
        theme={theme}
        toggleTheme={toggleTheme}
        onLogout={handleLogout}
      />

      <main className="dashboard-page">
        <Outlet />
      </main>
    </>
  )
}


// Main application
function AppLayout() {
  const [theme, toggleTheme] = useTheme()
  const [auth, setAuth] = useState(null)

  const navigate = useNavigate()

  const close = useCallback(() => {
    setAuth(null)
  }, [])

  const goToDashboard = useCallback(() => {
    navigate('/dashboard')
  }, [navigate])

  return (
    <>
      <Routes>

        {/* Public landing page */}
        <Route
          path="/"
          element={
            <>
              <Navbar
                theme={theme}
                toggleTheme={toggleTheme}
                openAuth={setAuth}
              />

              <main>
                <Hero
                  openAuth={setAuth}
                  openDashboard={goToDashboard}
                />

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
          }
        />

        {/* Logged-in application */}
        <Route
          path="/dashboard"
          element={
            <DashboardLayout
              theme={theme}
              toggleTheme={toggleTheme}
            />
          }
        >
          <Route index element={<Dashboard />} />

          <Route
            path="medications"
            element={<MedicationManager />}
          />

          <Route
            path="dose-history"
            element={<DoseHistory />}
          />

          <Route
            path="caregivers"
            element={<CaregiverManager />}
          />

          <Route
            path="reports"
            element={<PatientReports />}
          />

          <Route
            path="workflow"
            element={<WorkflowGuide />}
          />

          <Route
            path="about"
            element={<PrototypeInfo />}
          />
        </Route>

        {/* Invalid page */}
        <Route
          path="*"
          element={
            <main className="not-found wrap">
              <h2>Page not found</h2>
              <a className="btn primary" href="/">
                Back to home
              </a>
            </main>
          }
        />

      </Routes>

      {/* Login modal */}
      {auth && (
        <AuthModal
          mode={auth}
          setMode={setAuth}
          onClose={close}
          onSuccess={() => {
            setAuth(null)
            navigate('/dashboard')
          }}
        />
      )}
    </>
  )
}


export default function App() {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  )
}
