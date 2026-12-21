import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Activity, CheckCircle2, AlertCircle, Calendar } from 'lucide-react'
import {
  fetchConnectedPatientsApi,
  fetchCaregiverPatientAdherenceApi,
} from '../../utils/caregiverApiClient.js'
import {
  CaregiverLoading,
  CaregiverError,
  CaregiverEmpty,
  PatientSelector,
} from './CaregiverStateBanner.jsx'

function PeriodCard({ title, period }) {
  const pct = period?.adherence ?? 0
  return (
    <div className="person-a-card">
      <h3><Calendar size={17} /> {title}</h3>
      <div className="report-progress">
        <div className="report-progress-fill" style={{ width: `${pct}%` }} />
      </div>
      {period?.unavailable ? (
        <p className="empty">No taken or missed dose records for this period.</p>
      ) : (
        <p>
          <strong>{pct}%</strong> adherence · {period.taken} taken · {period.missed} missed ({period.eligibleScheduledDoses} recorded)
        </p>
      )}
    </div>
  )
}

export default function CaregiverReports() {
  const [searchParams] = useSearchParams()
  const initialPatientId = searchParams.get('patientId') || ''

  const [patients, setPatients] = useState([])
  const [selectedPatientId, setSelectedPatientId] = useState(initialPatientId)
  const [report, setReport] = useState(null)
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

    fetchCaregiverPatientAdherenceApi(selectedPatientId)
      .then((data) => {
        if (active) setReport(data)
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
    <section className="person-a-section" id="caregiver-reports">
      <div className="person-a-heading">
        <div>
          <span className="eyebrow">Caregiver Portal · Adherence insights</span>
          <h2>Adherence Reports</h2>
          <p>Daily, weekly, and monthly adherence summaries for connected patients.</p>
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

      {loading && <CaregiverLoading label="Loading adherence report..." />}
      {!loading && error && <CaregiverError error={error} />}

      {!loading && !error && report && (
        <>
          <div className="person-a-stats">
            <div className="person-a-card">
              <Activity size={20} />
              <strong>{report.monthly?.unavailable ? 'N/A' : `${report.monthly.adherence}%`}</strong>
              <span>30-day adherence</span>
            </div>
            <div className="person-a-card">
              <CheckCircle2 size={20} />
              <strong>{report.monthly?.taken ?? 0}</strong>
              <span>30-day taken</span>
            </div>
            <div className="person-a-card">
              <AlertCircle size={20} />
              <strong>{report.monthly?.missed ?? 0}</strong>
              <span>30-day missed</span>
            </div>
          </div>

          <PeriodCard title="Daily adherence (Today)" period={report.daily} />
          <PeriodCard title="Weekly adherence (Last 7 days)" period={report.weekly} />
          <PeriodCard title="Monthly adherence (Last 30 days)" period={report.monthly} />

          <div className="person-a-card">
            <h3>Medicine-wise summary (30 days)</h3>
            {!report.medicineSummary?.length ? (
              <p className="empty">No medicines recorded.</p>
            ) : (
              <div className="report-table-wrap">
                <table className="report-table">
                  <thead>
                    <tr>
                      <th>Medicine</th>
                      <th>Taken</th>
                      <th>Missed</th>
                      <th>Adherence</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.medicineSummary.map((m) => (
                      <tr key={m.id}>
                        <td>{m.name}</td>
                        <td>{m.taken}</td>
                        <td>{m.missed}</td>
                        <td>{m.adherence === null ? 'No records' : `${m.adherence}%`}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  )
}
