import { useEffect, useMemo, useState } from 'react'
import { FileText, Printer, CheckCircle2, AlertCircle, Activity } from 'lucide-react'
import { DEFAULT_PATIENT_ID } from '../data/demoPatients.js'
import { CATALOG } from '../data/catalog.js'
import { loadPatients } from '../utils/demoStorage.js'
import { useAuth } from '../context/AuthContext.jsx'
import { fetchAdherenceReportApi, fetchMyProfile } from '../utils/apiClient.js'

const todayString = () => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const formatDate = (date) => {
  if (!date) return 'Date unavailable'
  return new Date(`${date}T12:00:00`).toLocaleDateString()
}

const formatTime = (time) => {
  if (!time) return 'Time unavailable'
  const [hours, minutes] = time.split(':').map(Number)
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return 'Time unavailable'

  const suffix = hours >= 12 ? 'PM' : 'AM'
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${suffix}`
}

export default function PatientReports({
  patientId = DEFAULT_PATIENT_ID,
}) {
  const { user } = useAuth()
  const isAuthenticated = Boolean(user)

  const [patients, setPatients] = useState([])
  const [authReport, setAuthReport] = useState(null)
  const [authProfileId, setAuthProfileId] = useState('')
  const [loading, setLoading] = useState(isAuthenticated)
  const [range, setRange] = useState('30')

  useEffect(() => {
    let active = true
    if (isAuthenticated) {
      setLoading(true)
      Promise.all([fetchAdherenceReportApi(range), fetchMyProfile().catch(() => null)])
        .then(([reportData, profileData]) => {
          if (!active) return
          setAuthReport(reportData?.report || null)
          setAuthProfileId(profileData?.profile?._id || user.id)
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    } else {
      setPatients(loadPatients())
      setLoading(false)
    }
    return () => {
      active = false
    }
  }, [isAuthenticated, user?.id, range])

  const demoPatient = patients.find((item) => item.id === patientId)

  const demoReport = useMemo(() => {
    if (isAuthenticated || !demoPatient) return null

    const endDate = new Date(`${todayString()}T23:59:59`)
    const startDate = new Date(endDate)
    startDate.setDate(startDate.getDate() - Number(range) + 1)

    const records = (demoPatient.doseLog || []).filter((record) => {
      if (!record.date) return false

      const recordDate = new Date(`${record.date}T12:00:00`)
      return recordDate >= startDate && recordDate <= endDate
    })

    const taken = records.filter((record) => record.status === 'taken').length
    const missed = records.filter((record) => record.status === 'missed').length
    const total = taken + missed
    const adherence = total > 0 ? Math.round((taken / total) * 100) : 0

    const medicineSummary = (demoPatient.medicines || []).map((medicine) => {
      const medicineRecords = records.filter(
        (record) => record.medicineId === medicine.id
      )

      const medicineTaken = medicineRecords.filter(
        (record) => record.status === 'taken'
      ).length

      const medicineMissed = medicineRecords.filter(
        (record) => record.status === 'missed'
      ).length

      const medicineTotal = medicineTaken + medicineMissed

      return {
        id: medicine.id,
        name:
          CATALOG.find((item) => item.id === medicine.medId)?.name ||
          medicine.medId ||
          'Medicine',
        taken: medicineTaken,
        missed: medicineMissed,
        adherence:
          medicineTotal > 0
            ? Math.round((medicineTaken / medicineTotal) * 100)
            : null,
      }
    })

    return {
      records,
      taken,
      missed,
      total,
      adherence,
      medicineSummary,
    }
  }, [isAuthenticated, demoPatient, range])

  const report = isAuthenticated ? authReport : demoReport
  const displayName = isAuthenticated ? user.name : demoPatient?.name
  const displayId = isAuthenticated ? authProfileId : demoPatient?.id

  if (loading || !report || (!isAuthenticated && !demoPatient)) {
    return (
      <section className="person-a-section">
        <p>Loading patient report...</p>
      </section>
    )
  }

  const recentRecords = [...(report.records || [])]
    .sort((a, b) => {
      const dateCompare = String(b.date || '').localeCompare(
        String(a.date || '')
      )

      if (dateCompare !== 0) return dateCompare

      return String(b.scheduledTime || '').localeCompare(
        String(a.scheduledTime || '')
      )
    })
    .slice(0, 10)

  return (
    <section className="person-a-section" id="patient-reports">
      <div className="person-a-heading">
        <div>
          <span className="eyebrow">Person A · Patient reports</span>
          <h2>Adherence Reports</h2>
          <p>Review the patient's recorded medication adherence.</p>
        </div>

        <button
          className="btn primary sm"
          onClick={() => window.print()}
        >
          <Printer size={15} /> Print / Save PDF
        </button>
      </div>

      <div className="person-a-card report-toolbar">
        <label>
          Report period
          <select
            value={range}
            onChange={(event) => setRange(event.target.value)}
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
          </select>
        </label>

        <div>
          <strong>{displayName}</strong>
          <span>Patient ID: {displayId}</span>
        </div>
      </div>

      <div className="person-a-stats">
        <div className="person-a-card">
          <Activity size={20} />
          <strong>{report.adherence}%</strong>
          <span>Adherence</span>
        </div>

        <div className="person-a-card">
          <CheckCircle2 size={20} />
          <strong>{report.taken}</strong>
          <span>Doses taken</span>
        </div>

        <div className="person-a-card">
          <AlertCircle size={20} />
          <strong>{report.missed}</strong>
          <span>Doses missed</span>
        </div>

        <div className="person-a-card">
          <FileText size={20} />
          <strong>{report.total}</strong>
          <span>Recorded doses</span>
        </div>
      </div>

      <div className="person-a-card">
        <h3>Overall adherence</h3>

        <div className="report-progress">
          <div
            className="report-progress-fill"
            style={{ width: `${report.adherence}%` }}
          />
        </div>

        <p>
          {report.total > 0
            ? `${report.adherence}% of recorded doses were marked as taken.`
            : 'No taken or missed dose records are available for this period.'}
        </p>
      </div>

      <div className="person-a-card">
        <h3>Medicine-wise summary</h3>

        {report.medicineSummary.length === 0 ? (
          <p className="empty">No medicines available.</p>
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
                {report.medicineSummary.map((medicine) => (
                  <tr key={medicine.id}>
                    <td>{medicine.name}</td>
                    <td>{medicine.taken}</td>
                    <td>{medicine.missed}</td>
                    <td>
                      {medicine.adherence === null
                        ? 'No records'
                        : `${medicine.adherence}%`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="person-a-card">
        <h3>Recent dose records</h3>

        {recentRecords.length === 0 ? (
          <p className="empty">No dose records found for this period.</p>
        ) : (
          <div className="dose-history-list">
            {recentRecords.map((record, index) => {
              const medSummary = report.medicineSummary.find(
                (item) => item.id === record.medicineId
              )
              const medicineName = medSummary?.name || 'Medicine'

              return (
                <article
                  className="dose-history-item"
                  key={record.id || `${record.medicineId}-${record.date}-${record.scheduledTime}-${index}`}
                >
                  <div>
                    <h4>{medicineName}</h4>
                    <p>
                      {formatDate(record.date)} · {formatTime(record.scheduledTime)}
                    </p>
                  </div>

                  <span className={`medicine-status ${record.status || 'pending'}`}>
                    {record.status || 'Unknown'}
                  </span>
                </article>
              )
            })}
          </div>
        )}
      </div>

      <p className="person-a-note">
        This report uses only recorded taken and missed doses. Pending doses
        are not included in the adherence percentage.
      </p>
    </section>
  )
}
