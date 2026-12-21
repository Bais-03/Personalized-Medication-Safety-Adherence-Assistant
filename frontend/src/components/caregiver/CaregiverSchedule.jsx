import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Clock, CheckCircle2, AlertCircle, Pill } from 'lucide-react'
import {
  fetchConnectedPatientsApi,
  fetchCaregiverPatientDosesApi,
  fetchCaregiverPatientScheduleApi,
} from '../../utils/caregiverApiClient.js'
import {
  CaregiverLoading,
  CaregiverError,
  CaregiverEmpty,
  PatientSelector,
} from './CaregiverStateBanner.jsx'

const todayString = () => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

export default function CaregiverSchedule({ mode = 'schedule' }) {
  const [searchParams] = useSearchParams()
  const initialPatientId = searchParams.get('patientId') || ''

  const [patients, setPatients] = useState([])
  const [selectedPatientId, setSelectedPatientId] = useState(initialPatientId)
  const [selectedDate, setSelectedDate] = useState(todayString())
  const [dosesData, setDosesData] = useState(null)
  const [dosesDenied, setDosesDenied] = useState(null)
  const [medsData, setMedsData] = useState([])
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
    setDosesDenied(null)

    const fetchDoses = fetchCaregiverPatientDosesApi(selectedPatientId, selectedDate).catch((err) => {
      if (err.status === 403) return { denied: err }
      throw err
    })
    const fetchSchedule = fetchCaregiverPatientScheduleApi(selectedPatientId).catch((err) => {
      if (err.status === 403) return { medications: [], denied: err }
      return { medications: [] }
    })

    Promise.all([fetchDoses, fetchSchedule])
      .then(([doses, schedule]) => {
        if (!active) return
        if (mode === 'missed' && doses?.denied) {
          setError(doses.denied)
          setDosesData(null)
          return
        }
        if (doses?.denied && schedule?.denied) {
          setError(schedule.denied)
          setDosesData(null)
          setMedsData([])
          return
        }
        setDosesDenied(doses?.denied || null)
        setDosesData(doses?.denied ? null : doses)
        setMedsData(schedule?.medications || [])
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
  }, [selectedPatientId, selectedDate, mode])

  const isMissedOnly = mode === 'missed'
  const allToday = [
    ...(dosesData?.pending || []).map((d) => ({ ...d, displayStatus: d.scheduledTime > '12:00' ? 'Upcoming' : 'Pending' })),
    ...(dosesData?.taken || []).map((d) => ({ ...d, displayStatus: 'Taken' })),
    ...(dosesData?.missed || []).map((d) => ({ ...d, displayStatus: 'Missed' })),
  ].sort((a, b) => String(a.scheduledTime || '').localeCompare(String(b.scheduledTime || '')))

  return (
    <section className="person-a-section" id="caregiver-schedule">
      <div className="person-a-heading">
        <div>
          <span className="eyebrow">Caregiver Portal · Read-only monitoring</span>
          <h2>{isMissedOnly ? 'Missed & Recorded Doses' : 'Medication Schedule'}</h2>
          <p>
            {isMissedOnly
              ? 'Review missed and confirmed doses for your connected patients.'
              : 'View scheduled medicines and daily dose statuses.'}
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

      {patients.length > 0 && (
        <div className="person-a-card">
          <label className="date-filter">
            Filter by date
            <input
              type="date"
              value={selectedDate}
              max={todayString()}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </label>
        </div>
      )}

      {loading && <CaregiverLoading label="Loading schedule..." />}
      {!loading && error && <CaregiverError error={error} />}

      {!loading && !error && dosesDenied && !isMissedOnly && (
        <CaregiverError error={dosesDenied} />
      )}

      {!loading && !error && dosesData && (
        <>
          <div className="person-a-stats">
            <div className="person-a-card">
              <CheckCircle2 size={20} />
              <strong>{dosesData.taken?.length ?? 0}</strong>
              <span>Taken</span>
            </div>
            <div className="person-a-card">
              <AlertCircle size={20} />
              <strong>{dosesData.missed?.length ?? 0}</strong>
              <span>Missed</span>
            </div>
            <div className="person-a-card">
              <Clock size={20} />
              <strong>{dosesData.pending?.length ?? 0}</strong>
              <span>Upcoming / Pending</span>
            </div>
          </div>

          <div className="person-a-card">
            <h3>
              {isMissedOnly ? 'Missed doses for ' : 'Scheduled doses for '}
              {selectedDate}
            </h3>

            {(isMissedOnly ? dosesData.missed : allToday).length === 0 ? (
              <p className="empty">
                {isMissedOnly
                  ? 'No missed doses recorded for this date.'
                  : 'No medicines scheduled for this date.'}
              </p>
            ) : (
              <div className="dose-history-list">
                {(isMissedOnly ? dosesData.missed : allToday).map((dose, idx) => (
                  <article className="dose-history-item" key={`${dose.medicationId}-${dose.scheduledTime}-${idx}`}>
                    <div>
                      <h4>{dose.medicationName}</h4>
                      <p>{dose.dosage} · {dose.scheduledTime}</p>
                    </div>
                    <span className={`medicine-status ${dose.status}`}>
                      {dose.displayStatus || dose.status}
                    </span>
                  </article>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {!loading && !error && !isMissedOnly && medsData.length > 0 && (
        <div className="person-a-card">
          <h3><Pill size={18} /> Full medication schedule</h3>
          <div className="medicine-list">
            {medsData.map((m) => (
              <article className="medicine-item" key={m.id}>
                <div className="medicine-info">
                  <h4>{m.name}</h4>
                  <p>{m.dosage} · {m.scheduledTime} · {m.frequency}</p>
                  <small>{(m.days || []).join(', ')}</small>
                </div>
                <span className={`medicine-status ${m.status === 'paused' ? 'paused' : 'active'}`}>
                  {m.status}
                </span>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
