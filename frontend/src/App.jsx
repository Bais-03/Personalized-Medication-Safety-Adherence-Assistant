import { useState, useCallback, useEffect } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  Outlet,
  useNavigate
} from 'react-router-dom'

import { useTheme } from './hooks.js'
import { logout as logoutRequest, refreshSession } from './utils/authClient.js'
import { AuthContext, useAuth } from './context/AuthContext.jsx'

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

import CaregiverOverview from './components/caregiver/CaregiverOverview.jsx'
import CaregiverPatients from './components/caregiver/CaregiverPatients.jsx'
import CaregiverSchedule from './components/caregiver/CaregiverSchedule.jsx'
import CaregiverSafetyAlerts from './components/caregiver/CaregiverSafetyAlerts.jsx'
import CaregiverReports from './components/caregiver/CaregiverReports.jsx'
import CaregiverNotifications from './components/caregiver/CaregiverNotifications.jsx'
import CaregiverSettings from './components/caregiver/CaregiverSettings.jsx'
import CaregiverInvitations from './components/caregiver/CaregiverInvitations.jsx'


// Logged-in application layout
function DashboardLayout({ theme, toggleTheme, onUserLogout }) {
  const navigate = useNavigate()
  const { user, authLoading } = useAuth()

  const handleLogout = async () => {
    await logoutRequest()
    onUserLogout?.()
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
        {authLoading ? (
          <section className="person-a-section">
            <p>Loading your account...</p>
          </section>
        ) : (
          <Outlet key={user?.id || 'demo'} />
        )}
      </main>
    </>
  )
}


// Main application
function AppLayout() {
  const [theme, toggleTheme] = useTheme()
  const [auth, setAuth] = useState(null)
  const [currentUser, setCurrentUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)

  const navigate = useNavigate()

  useEffect(() => {
    let active = true
    refreshSession()
      .then((data) => {
        if (active && data?.user) {
          setCurrentUser(data.user)
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setAuthLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const close = useCallback(() => {
    setAuth(null)
  }, [])

  const goToDashboard = useCallback(() => {
    navigate('/dashboard')
  }, [navigate])

  return (
    <AuthContext.Provider value={{ user: currentUser, authLoading }}>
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
              onUserLogout={() => setCurrentUser(null)}
            />
          }
        >
          <Route
            index
            element={
              currentUser?.role === 'caregiver' ? (
                <CaregiverOverview />
              ) : (
                <Dashboard />
              )
            }
          />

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

          {/* Caregiver portal routes */}
          <Route path="caregiver/patients" element={<CaregiverPatients />} />
          <Route path="caregiver/patients/:patientId" element={<CaregiverPatients />} />
          <Route path="caregiver/schedule" element={<CaregiverSchedule mode="schedule" />} />
          <Route path="caregiver/missed-doses" element={<CaregiverSchedule mode="missed" />} />
          <Route path="caregiver/safety-alerts" element={<CaregiverSafetyAlerts />} />
          <Route path="caregiver/reports" element={<CaregiverReports />} />
          <Route path="caregiver/notifications" element={<CaregiverNotifications />} />
          <Route path="caregiver/invitations" element={<CaregiverInvitations />} />
          <Route path="caregiver/settings" element={<CaregiverSettings />} />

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
          onSuccess={(data) => {
            if (data?.user) setCurrentUser(data.user)
            setAuth(null)
            navigate('/dashboard')
          }}
        />
      )}
    </AuthContext.Provider>
  )
}


export default function App() {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  )
}
