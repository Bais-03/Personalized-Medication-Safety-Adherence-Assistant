import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Users,
  Pill,
  Clock,
  Activity,
  ArrowLeft,
  ArrowRight,
  ShieldAlert,
  Calendar,
} from 'lucide-react'
import {
  fetchConnectedPatientsApi,
  fetchCaregiverPatientOverviewApi,
} from '../../utils/caregiverApiClient.js'
import {
  CaregiverLoading,
  CaregiverError,
  CaregiverEmpty,
} from './CaregiverStateBanner.jsx'

export default function CaregiverPatients() {
  const { patientId } = useParams()
  const navigate = useNavigate()

  const [patients, setPatients] = useState([])
  const [overview, setOverview] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)

    if (patientId) {
      fetchCaregiverPatientOverviewApi(patientId)
        .then((data) => {
          if (active) setOverview(data)
        })
        .catch((err) => {
          if (active) setError(err)
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    } else {
      fetchConnectedPatientsApi()
        .then((data) => {
          if (active) setPatients(data?.patients || [])
        })
        .catch((err) => {
          if (active) setError(err)
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    }

    return () => {
      active = false
    }
  }, [patientId])

  if (loading) {
    return (
      <section className="person-a-section">
        <CaregiverLoading label="Loading patient information..." />
      </section>
    )
  }

  if (error) {
    return (
      <section className="person-a-section">
        <CaregiverError error={error} />
      </section>
    )
  }

  if (patientId && overview) {
    const perms = overview.permissions || {}
    return (
      <section className="person-a-section" id="caregiver-patient-detail">
        <div className="person-a-heading">
          <div>
            <span className="eyebrow">Connected Patient · {overview.relationship}</span>
            <h2>{overview.patientName}</h2>
            <p>Timezone: {overview.timezone || 'UTC'}</p>
          </div>
          <button
            className="btn ghost sm"
            onClick={() => navigate('/dashboard/caregiver/patients')}
          >
            <ArrowLeft size={14} /> All patients
          </button>
        </div>

        <div className="person-a-stats">
          <div className="person-a-card">
            <Pill size={20} />
            <strong>
              {overview.medicationCount !== null ? overview.medicationCount : 'Restricted'}
            </strong>
            <span>Active medications</span>
          </div>
          <div className="person-a-card">
            <Clock size={20} />
            <strong>
              {overview.nextScheduledDose
                ? `${overview.nextScheduledDose.medicationName} (${overview.nextScheduledDose.scheduledTime})`
                : perms.viewMedicationSchedule && perms.viewDoseStatus
                  ? 'None pending today'
                  : 'Restricted'}
            </strong>
            <span>Next scheduled dose</span>
          </div>
          <div className="person-a-card">
            <Activity size={20} />
            <strong>
              {overview.adherenceSummary
                ? overview.adherenceSummary.unavailable
                  ? 'No records'
                  : `${overview.adherenceSummary.adherence}%`
                : 'Restricted'}
            </strong>
            <span>7-day adherence</span>
          </div>
        </div>

        <div className="person-a-card">
          <h3>Monitoring sections</h3>
          <div className="medicine-actions">
            <button
              className="btn primary sm"
              onClick={() => navigate(`/dashboard/caregiver/schedule?patientId=${overview.patientId}`)}
            >
              <Calendar size={14} /> Medication Schedule
            </button>
            <button
              className="btn ghost sm"
              onClick={() => navigate(`/dashboard/caregiver/missed-doses?patientId=${overview.patientId}`)}
            >
              <Clock size={14} /> Dose & Missed History
            </button>
            <button
              className="btn ghost sm"
              onClick={() => navigate(`/dashboard/caregiver/safety-alerts?patientId=${overview.patientId}`)}
            >
              <ShieldAlert size={14} /> Safety Alerts
            </button>
            <button
              className="btn ghost sm"
              onClick={() => navigate(`/dashboard/caregiver/reports?patientId=${overview.patientId}`)}
            >
              <Activity size={14} /> Adherence Reports
            </button>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="person-a-section" id="caregiver-patients">
      <div className="person-a-heading">
        <div>
          <span className="eyebrow">Caregiver Portal</span>
          <h2>Connected Patients</h2>
          <p>Patients who have granted you active monitoring access.</p>
        </div>
      </div>

      {patients.length === 0 ? (
        <CaregiverEmpty message="No connected patients found. Accept a pending invitation on your dashboard." />
      ) : (
        <div className="medicine-list">
          {patients.map((p) => (
            <article className="person-a-card medicine-item" key={p.id}>
              <div className="medicine-info">
                <h4>{p.patientName || 'Patient'}</h4>
                <p>Relationship: {p.relationship}</p>
                <span className={`medicine-status ${p.active ? 'active' : 'paused'}`}>
                  {p.invitationStatus} · {p.active ? 'Active' : 'Paused'}
                </span>
              </div>
              <div className="medicine-actions">
                <button
                  className="btn primary sm"
                  onClick={() => navigate(`/dashboard/caregiver/patients/${p.patientId}`)}
                >
                  Open patient dashboard <ArrowRight size={14} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
