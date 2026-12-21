import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ShieldAlert, AlertTriangle, ShieldCheck } from 'lucide-react'
import {
  fetchConnectedPatientsApi,
  fetchCaregiverPatientSafetyAlertsApi,
} from '../../utils/caregiverApiClient.js'
import {
  CaregiverLoading,
  CaregiverError,
  CaregiverEmpty,
  PatientSelector,
} from './CaregiverStateBanner.jsx'

const SEV_MAP = {
  critical: { label: 'Critical', cls: 'crit' },
  major: { label: 'Major', cls: 'major' },
  moderate: { label: 'Moderate', cls: 'mod' },
  minor: { label: 'Minor', cls: 'minor' },
}

export default function CaregiverSafetyAlerts() {
  const [searchParams] = useSearchParams()
  const initialPatientId = searchParams.get('patientId') || ''

  const [patients, setPatients] = useState([])
  const [selectedPatientId, setSelectedPatientId] = useState(initialPatientId)
  const [alerts, setAlerts] = useState([])
  const [unavailable, setUnavailable] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let active = true
    fetchConnectedPatientsApi()
      .then((res) => {
        if (!active) return
        const list = res?.patients || []
        setPatients(list)
        setSelectedPatientId((current) => current || list[0]?.patientId || '')
        if (!initialPatientId && list.length === 0) {
          setLoading(false)
        }
      })
      .catch((err) => {
        if (active) {
          setError(err)
          setLoading(false)
        }
      })
    return () => {
      active = false
    }
  }, [initialPatientId])

  useEffect(() => {
    if (!selectedPatientId) return
    let active = true
    setLoading(true)
    setError(null)

    fetchCaregiverPatientSafetyAlertsApi(selectedPatientId)
      .then((data) => {
        if (!active) return
        setAlerts(data?.alerts || [])
        setUnavailable(Boolean(data?.unavailable))
      })
      .catch((err) => {
        if (active) setError(err)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [selectedPatientId])

  return (
    <section className="person-a-section" id="caregiver-safety-alerts">
      <div className="person-a-heading">
        <div>
          <span className="eyebrow">Caregiver Portal · Safety monitoring</span>
          <h2>Patient Safety Alerts</h2>
          <p>Review permitted medication safety alerts for connected patients.</p>
        </div>
      </div>

      <div className="prototype-safety-notice">
        <ShieldAlert size={22} />
        <div>
          <h3>Important caregiver notice</h3>
          <p>
            Caregivers must not independently change prescriptions, dosages, or
            medication schedules. Raise any safety alerts with the patient and a
            qualified healthcare professional.
          </p>
        </div>
      </div>

      <PatientSelector
        patients={patients}
        selectedId={selectedPatientId}
        onChange={setSelectedPatientId}
      />

      {!patients.length && !loading && (
        <CaregiverEmpty message="No connected patients available." />
      )}

      {loading && <CaregiverLoading label="Loading safety alerts..." />}
      {!loading && error && <CaregiverError error={error} />}

      {!loading && !error && selectedPatientId && (
        <div className="person-a-card">
          <h3>Active & recorded alerts</h3>
          {unavailable || alerts.length === 0 ? (
            <div className="alert good">
              <ShieldCheck size={18} />
              <div>
                <b>No safety alerts recorded</b>
                <p>No active medication safety alerts are currently stored for this patient.</p>
              </div>
            </div>
          ) : (
            <div className="alert-list">
              {alerts.map((a) => {
                const sev = SEV_MAP[a.severity] || SEV_MAP.moderate
                return (
                  <article key={a.id} className={`alert ${sev.cls}`}>
                    <AlertTriangle size={18} />
                    <div>
                      <div className="a-top">
                        <span className="sev">{sev.label}</span>
                        <span className="rule">{a.category} · {a.matchedRuleCode} · {a.status}</span>
                      </div>
                      {a.involvedMedications?.length > 0 && (
                        <b>{a.involvedMedications.join(' + ')}</b>
                      )}
                      <p>{a.explanation}</p>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
