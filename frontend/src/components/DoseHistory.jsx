import { useEffect, useState } from 'react'
import { Clock, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react'
import { DEFAULT_PATIENT_ID } from '../data/demoPatients.js'
import { CATALOG } from '../data/catalog.js'
import { loadPatients, savePatients } from '../utils/demoStorage.js'
import { useAuth } from '../context/AuthContext.jsx'
import {
  fetchMedicationsApi,
  fetchDosesApi,
  recordDoseApi,
  checkMissedDosesApi,
} from '../utils/apiClient.js'

const todayString = () => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const weekday = (date) =>
  date.toLocaleDateString('en-US', { weekday: 'short' })

const formatTime = (time) => {
  if (!time) return ''
  const [hours, minutes] = time.split(':').map(Number)
  const suffix = hours >= 12 ? 'PM' : 'AM'
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${suffix}`
}

export default function DoseHistory({ patientId = DEFAULT_PATIENT_ID }) {
  const { user } = useAuth()
  const isAuthenticated = Boolean(user)

  const [patients, setPatients] = useState([])
  const [authMeds, setAuthMeds] = useState([])
  const [authDoses, setAuthDoses] = useState([])
  const [loading, setLoading] = useState(isAuthenticated)
  const [selectedDate, setSelectedDate] = useState(todayString())
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true
    if (isAuthenticated) {
      setLoading(true)
      Promise.all([fetchMedicationsApi(), fetchDosesApi(selectedDate)])
        .then(([medData, doseData]) => {
          if (!active) return
          setAuthMeds(medData?.medications || [])
          setAuthDoses(doseData?.doses || [])
        })
        .catch((err) => {
          if (active) setMessage(err.message || 'Could not load dose history.')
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
  }, [isAuthenticated, user?.id, selectedDate])

  const demoPatient = patients.find((item) => item.id === patientId)
  const medicines = isAuthenticated ? authMeds : (demoPatient?.medicines || [])
  const doseLog = isAuthenticated ? authDoses : (demoPatient?.doseLog || [])

  const persistDemo = (updatedPatients) => {
    savePatients(updatedPatients)
    setPatients(updatedPatients)
  }

  if (loading || (!isAuthenticated && !demoPatient)) {
    return (
      <section className="person-a-section">
        <p>Loading dose history...</p>
      </section>
    )
  }

  const dateObject = new Date(`${selectedDate}T12:00:00`)
  const selectedDay = weekday(dateObject)

  const scheduledMedicines = medicines.filter(
    (medicine) =>
      !medicine.paused && (medicine.days || []).includes(selectedDay)
  )

  const getDoseRecord = (medicine) =>
    doseLog.find(
      (record) =>
        record.medicineId === medicine.id &&
        record.date === selectedDate &&
        record.scheduledTime === medicine.time
    )

  const getStatus = (medicine) => {
    const record = getDoseRecord(medicine)
    if (record) return record.status

    const now = new Date()
    const scheduled = new Date(`${selectedDate}T${medicine.time}:00`)

    if (selectedDate < todayString()) return 'missed'
    if (selectedDate === todayString() && now > scheduled) return 'missed'

    return 'pending'
  }

  const updateDose = async (medicine, status) => {
    if (isAuthenticated) {
      try {
        const res = await recordDoseApi({
          medicineId: medicine.id,
          date: selectedDate,
          scheduledTime: medicine.time,
          status,
        })
        setAuthDoses((prev) => {
          const idx = prev.findIndex(
            (r) =>
              r.medicineId === medicine.id &&
              r.date === selectedDate &&
              r.scheduledTime === medicine.time
          )
          if (idx >= 0) {
            const copy = [...prev]
            copy[idx] = res.dose
            return copy
          }
          return [...prev, res.dose]
        })
        setMessage(
          status === 'taken'
            ? 'Dose marked as taken.'
            : 'Dose marked as missed.'
        )
      } catch (err) {
        setMessage(err.message || 'Could not update dose.')
      }
      return
    }

    const updatedPatients = patients.map((item) => {
      if (item.id !== patientId) return item

      const existingIndex = item.doseLog.findIndex(
        (record) =>
          record.medicineId === medicine.id &&
          record.date === selectedDate &&
          record.scheduledTime === medicine.time
      )

      const doseRecord = {
        id: existingIndex >= 0
          ? item.doseLog[existingIndex].id
          : `LOG-${Date.now()}`,
        medicineId: medicine.id,
        date: selectedDate,
        scheduledTime: medicine.time,
        status,
        confirmedAt: status === 'taken'
          ? new Date().toTimeString().slice(0, 5)
          : null,
      }

      const nextDoseLog = [...item.doseLog]

      if (existingIndex >= 0) {
        nextDoseLog[existingIndex] = doseRecord
      } else {
        nextDoseLog.push(doseRecord)
      }

      return { ...item, doseLog: nextDoseLog }
    })

    persistDemo(updatedPatients)
    setMessage(
      status === 'taken'
        ? 'Dose marked as taken.'
        : 'Dose marked as missed.'
    )
  }

  const checkMissedDoses = async () => {
    const now = new Date()
    const currentDate = todayString()
    const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`

    if (isAuthenticated) {
      try {
        const res = await checkMissedDosesApi({ date: currentDate, currentTime })
        setSelectedDate(currentDate)
        setAuthDoses(res.logs || [])
        setMessage(
          res.newlyMissed
            ? `${res.newlyMissed} overdue dose(s) recorded as missed.`
            : 'No new overdue doses found.'
        )
      } catch (err) {
        setMessage(err.message || 'Could not check missed doses.')
      }
      return
    }

    let newlyMissed = 0

    const updatedPatients = patients.map((item) => {
      if (item.id !== patientId) return item

      const nextDoseLog = [...item.doseLog]

      item.medicines
        .filter(
          (medicine) =>
            !medicine.paused &&
            medicine.days.includes(weekday(new Date(`${currentDate}T12:00:00`)))
        )
        .forEach((medicine) => {
          const scheduled = new Date(`${currentDate}T${medicine.time}:00`)

          if (now <= scheduled) return

          const index = nextDoseLog.findIndex(
            (record) =>
              record.medicineId === medicine.id &&
              record.date === currentDate &&
              record.scheduledTime === medicine.time
          )

          if (index >= 0 && nextDoseLog[index].status === 'taken') return
          if (index >= 0 && nextDoseLog[index].status === 'missed') return

          const missedRecord = {
            id: index >= 0 ? nextDoseLog[index].id : `LOG-${Date.now()}-${newlyMissed}`,
            medicineId: medicine.id,
            date: currentDate,
            scheduledTime: medicine.time,
            status: 'missed',
            confirmedAt: null,
          }

          if (index >= 0) {
            nextDoseLog[index] = missedRecord
          } else {
            nextDoseLog.push(missedRecord)
          }

          newlyMissed += 1
        })

      return { ...item, doseLog: nextDoseLog }
    })

    persistDemo(updatedPatients)

    setSelectedDate(currentDate)
    setMessage(
      newlyMissed
        ? `${newlyMissed} overdue dose(s) recorded as missed.`
        : 'No new overdue doses found.'
    )
  }

  const history = doseLog
    .filter((record) => record.date === selectedDate)
    .sort((a, b) =>
      String(a.scheduledTime || '').localeCompare(
        String(b.scheduledTime || '')
      )
    )

  const takenCount = scheduledMedicines.filter(
    (medicine) => getStatus(medicine) === 'taken'
  ).length

  const missedCount = scheduledMedicines.filter(
    (medicine) => getStatus(medicine) === 'missed'
  ).length

  return (
    <section className="person-a-section" id="dose-history">
      <div className="person-a-heading">
        <div>
          <span className="eyebrow">Person A · Adherence tracking</span>
          <h2>Dose History</h2>
          <p>Review scheduled doses and record taken or missed doses.</p>
        </div>

        <button className="btn primary sm" onClick={checkMissedDoses}>
          <RefreshCw size={15} /> Check missed doses
        </button>
      </div>

      <div className="person-a-stats">
        <div className="person-a-card">
          <CheckCircle2 size={20} />
          <strong>{takenCount}</strong>
          <span>Taken</span>
        </div>
        <div className="person-a-card">
          <AlertCircle size={20} />
          <strong>{missedCount}</strong>
          <span>Missed</span>
        </div>
        <div className="person-a-card">
          <Clock size={20} />
          <strong>{scheduledMedicines.length}</strong>
          <span>Scheduled</span>
        </div>
      </div>

      <div className="person-a-card">
        <label className="date-filter">
          Select date
          <input
            type="date"
            value={selectedDate}
            max={todayString()}
            onChange={(event) => {
              setSelectedDate(event.target.value)
              setMessage('')
            }}
          />
        </label>

        <div className="dose-history-list">
          {scheduledMedicines.length === 0 ? (
            <p className="empty">No medicines scheduled for this day.</p>
          ) : (
            scheduledMedicines
              .slice()
              .sort((a, b) =>
                String(a.time || '').localeCompare(String(b.time || ''))
              )
              .map((medicine) => {
                const details = CATALOG.find(
                  (item) => item.id === medicine.medId
                )
                const status = getStatus(medicine)

                return (
                  <article className="dose-history-item" key={medicine.id}>
                    <div>
                      <h4>{details?.name || medicine.medId}</h4>
                      <p>
                        {medicine.dose} · {formatTime(medicine.time)}
                      </p>
                      <span className={`medicine-status ${status}`}>
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                      </span>
                    </div>

                    <div className="medicine-actions">
                      <button
                        className="btn ghost sm"
                        onClick={() => updateDose(medicine, 'taken')}
                      >
                        <CheckCircle2 size={14} /> Taken
                      </button>
                      <button
                        className="btn ghost sm"
                        onClick={() => updateDose(medicine, 'missed')}
                      >
                        <AlertCircle size={14} /> Missed
                      </button>
                    </div>
                  </article>
                )
              })
          )}
        </div>
      </div>

      <div className="person-a-card">
        <h3>Recorded history</h3>

        {history.length === 0 ? (
          <p className="empty">No dose records for this date yet.</p>
        ) : (
          <div className="dose-history-list">
            {history.map((record) => {
              const medicine = medicines.find(
                (item) => item.id === record.medicineId
              )
              const details = CATALOG.find(
                (item) => item.id === medicine?.medId
              )

              return (
                <article className="dose-history-item" key={record.id}>
                  <div>
                    <h4>{details?.name || 'Medicine'}</h4>
                    <p>{record.scheduledTime ? formatTime(record.scheduledTime) : 'Time not recorded'}</p>
                  </div>
                  <span className={`medicine-status ${record.status}`}>
                    {record.status}
                  </span>
                </article>
              )
            })}
          </div>
        )}
      </div>

      {message && (
        <p className="person-a-message" role="status">
          {message}
        </p>
      )}

      <p className="person-a-note">
        {isAuthenticated
          ? 'Your dose history is saved securely to your MediSync account.'
          : 'Demo behaviour: missed-dose checks run only when you click the button. No background monitoring or real notifications are enabled.'}
      </p>
    </section>
  )
}
