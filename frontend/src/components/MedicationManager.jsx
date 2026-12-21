import { useEffect, useState, useRef } from 'react'
import { Plus, Pencil, Trash2, Pause, Play, X, Save, Pill } from 'lucide-react'
import { CATALOG } from '../data/catalog.js'
import { DEFAULT_PATIENT_ID } from '../data/demoPatients.js'
import { loadPatients, savePatients } from '../utils/demoStorage.js'
import { useAuth } from '../context/AuthContext.jsx'
import {
  fetchMedicationsApi,
  addMedicationApi,
  updateMedicationApi,
  togglePauseMedicationApi,
  deleteMedicationApi,
} from '../utils/apiClient.js'

const EMPTY_FORM = {
  medId: '',
  dose: '',
  time: '08:00',
  days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  foodNote: '',
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export default function MedicationManager({ patientId = DEFAULT_PATIENT_ID }) {
  const { user } = useAuth()
  const isAuthenticated = Boolean(user)

  const [patients, setPatients] = useState([])
  const [authMeds, setAuthMeds] = useState([])
  const [loading, setLoading] = useState(isAuthenticated)
  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [message, setMessage] = useState('')

  const formRef = useRef(null)

  useEffect(() => {
    if (showForm) {
      const timer = setTimeout(() => {
        formRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        })
      }, 100)

      return () => clearTimeout(timer)
    }
  }, [showForm])

  useEffect(() => {
    let active = true
    if (isAuthenticated) {
      setLoading(true)
      fetchMedicationsApi()
        .then((data) => {
          if (active) setAuthMeds(data?.medications || [])
        })
        .catch((err) => {
          if (active) setMessage(err.message || 'Could not load medications.')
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
  }, [isAuthenticated, user?.id])

  const demoPatient = patients.find((p) => p.id === patientId)
  const medicinesList = isAuthenticated ? authMeds : (demoPatient?.medicines || [])
  const displayName = isAuthenticated ? user.name : demoPatient?.name

  const persistDemo = (updatedPatients) => {
    savePatients(updatedPatients)
    setPatients(updatedPatients)
  }

  const openAddForm = () => {
    setForm(EMPTY_FORM)
    setEditingId(null)
    setShowForm(true)
    setMessage('')
  }

  const openEditForm = (medicine) => {
    setForm({
      medId: medicine.medId,
      dose: medicine.dose,
      time: medicine.time,
      days: [...(medicine.days || DAYS)],
      foodNote: medicine.foodNote || '',
    })
    setEditingId(medicine.id)
    setShowForm(true)
    setMessage('')
  }

  const handleMedicineChange = (medId) => {
    const medicine = CATALOG.find((item) => item.id === medId)
    setForm((current) => ({
      ...current,
      medId,
      dose: medicine?.strengths[0] || '',
    }))
  }

  const toggleDay = (day) => {
    setForm((current) => ({
      ...current,
      days: current.days.includes(day)
        ? current.days.filter((d) => d !== day)
        : [...current.days, day],
    }))
  }

  const saveMedicine = async (event) => {
    event.preventDefault()

    if (!isAuthenticated && !demoPatient) return

    if (!form.medId || !form.dose || !form.time || form.days.length === 0) {
      setMessage('Please complete all required fields and select at least one day.')
      return
    }

    if (isAuthenticated) {
      try {
        if (editingId) {
          const res = await updateMedicationApi(editingId, {
            medId: form.medId,
            dose: form.dose,
            time: form.time,
            days: form.days,
            foodNote: form.foodNote.trim(),
          })
          setAuthMeds((prev) =>
            prev.map((m) => (m.id === editingId ? res.medication : m))
          )
        } else {
          const res = await addMedicationApi({
            medId: form.medId,
            dose: form.dose,
            time: form.time,
            days: form.days,
            foodNote: form.foodNote.trim(),
          })
          setAuthMeds((prev) => [...prev, res.medication])
        }
        setShowForm(false)
        setEditingId(null)
        setForm(EMPTY_FORM)
        setMessage(editingId ? 'Medicine updated.' : 'Medicine added.')
      } catch (err) {
        setMessage(err.message || 'Failed to save medicine.')
      }
      return
    }

    const updatedMedicine = {
      id: editingId || `MED-${Date.now()}`,
      medId: form.medId,
      dose: form.dose,
      time: form.time,
      days: form.days,
      foodNote: form.foodNote.trim(),
      paused: false,
    }

    const updatedPatients = patients.map((p) => {
      if (p.id !== patientId) return p

      const medicines = editingId
        ? p.medicines.map((m) =>
            m.id === editingId
              ? { ...m, ...updatedMedicine, paused: m.paused }
              : m
          )
        : [...p.medicines, updatedMedicine]

      return { ...p, medicines }
    })

    persistDemo(updatedPatients)
    setShowForm(false)
    setEditingId(null)
    setForm(EMPTY_FORM)
    setMessage(editingId ? 'Medicine updated.' : 'Medicine added.')
  }

  const deleteMedicine = async (medicineId) => {
    if (isAuthenticated) {
      try {
        await deleteMedicationApi(medicineId)
        setAuthMeds((prev) => prev.filter((m) => m.id !== medicineId))
        setMessage('Medicine deleted.')
      } catch (err) {
        setMessage(err.message || 'Failed to delete medicine.')
      }
      return
    }

    if (!demoPatient) return

    const updatedPatients = patients.map((p) =>
      p.id === patientId
        ? { ...p, medicines: p.medicines.filter((m) => m.id !== medicineId) }
        : p
    )

    persistDemo(updatedPatients)
    setMessage('Medicine deleted.')
  }

  const togglePaused = async (medicineId) => {
    if (isAuthenticated) {
      try {
        const res = await togglePauseMedicationApi(medicineId)
        setAuthMeds((prev) =>
          prev.map((m) => (m.id === medicineId ? res.medication : m))
        )
        setMessage('Medicine status updated.')
      } catch (err) {
        setMessage(err.message || 'Failed to update medicine status.')
      }
      return
    }

    if (!demoPatient) return

    const updatedPatients = patients.map((p) =>
      p.id === patientId
        ? {
            ...p,
            medicines: p.medicines.map((m) =>
              m.id === medicineId ? { ...m, paused: !m.paused } : m
            ),
          }
        : p
    )

    persistDemo(updatedPatients)
    setMessage('Medicine status updated.')
  }

  if (loading || (!isAuthenticated && !demoPatient)) {
    return (
      <section className="person-a-section">
        <p>Loading medication data...</p>
      </section>
    )
  }

  return (
    <section className="person-a-section" id="medication-manager">
      <div className="person-a-heading">
        <div>
          <span className="eyebrow">Person A · Medication management</span>
          <h2>Medication Manager</h2>
          <p>Add, edit, pause, and manage the patient's medicine schedule.</p>
        </div>

        <button className="btn primary sm" onClick={openAddForm}>
          <Plus size={16} /> Add medicine
        </button>
      </div>

      <div className="person-a-card">
        <div className="person-a-card-heading">
          <h3><Pill size={18} /> {displayName}'s medicines</h3>
          <span className="count">{medicinesList.length} medicines</span>
        </div>

        {medicinesList.length === 0 ? (
          <p className="empty">No medicines added yet.</p>
        ) : (
          <div className="medicine-list">
            {medicinesList.map((medicine) => {
              const details = CATALOG.find((m) => m.id === medicine.medId)

              return (
                <article className="medicine-item" key={medicine.id}>
                  <div className="medicine-info">
                    <h4>{details?.name || medicine.medId}</h4>
                    <p>
                      {medicine.dose} · {medicine.time}
                    </p>
                    <small>
                      {(medicine.days || []).join(', ')}
                      {medicine.foodNote ? ` · ${medicine.foodNote}` : ''}
                    </small>
                    <span className={`medicine-status ${medicine.paused ? 'paused' : 'active'}`}>
                      {medicine.paused ? 'Paused' : 'Active'}
                    </span>
                  </div>

                  <div className="medicine-actions">
                    <button
                      className="btn ghost sm"
                      onClick={() => openEditForm(medicine)}
                      aria-label="Edit medicine"
                    >
                      <Pencil size={14} /> Edit
                    </button>

                    <button
                      className="btn ghost sm"
                      onClick={() => togglePaused(medicine.id)}
                    >
                      {medicine.paused ? <Play size={14} /> : <Pause size={14} />}
                      {medicine.paused ? 'Resume' : 'Pause'}
                    </button>

                    <button
                      className="btn ghost sm"
                      onClick={() => deleteMedicine(medicine.id)}
                      aria-label="Delete medicine"
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>

      {message && <p className="person-a-message" role="status">{message}</p>}

      {showForm && (
        <div
          className="person-a-card medicine-form-card"
          ref={formRef}
        >
          <div className="person-a-card-heading">
            <h3>{editingId ? 'Edit medicine' : 'Add a new medicine'}</h3>
            <button
              className="icon-btn"
              onClick={() => setShowForm(false)}
              aria-label="Close form"
            >
              <X size={18} />
            </button>
          </div>

          <form onSubmit={saveMedicine}>
            <label>
              Medicine
              <select
                value={form.medId}
                onChange={(e) => handleMedicineChange(e.target.value)}
                required
              >
                <option value="">Select a medicine</option>
                {CATALOG.map((medicine) => (
                  <option key={medicine.id} value={medicine.id}>
                    {medicine.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Dose / Strength
              <select
                value={form.dose}
                onChange={(e) => setForm({ ...form, dose: e.target.value })}
                required
                disabled={!form.medId}
              >
                <option value="">Select strength</option>
                {(CATALOG.find((m) => m.id === form.medId)?.strengths || []).map((strength) => (
                  <option key={strength} value={strength}>{strength}</option>
                ))}
              </select>
            </label>

            <label>
              Scheduled time
              <input
                type="time"
                value={form.time}
                onChange={(e) => setForm({ ...form, time: e.target.value })}
                required
              />
            </label>

            <div className="medicine-days">
              <span>Schedule days</span>
              <div>
                {DAYS.map((day) => (
                  <label key={day}>
                    <input
                      type="checkbox"
                      checked={form.days.includes(day)}
                      onChange={() => toggleDay(day)}
                    />
                    {day}
                  </label>
                ))}
              </div>
            </div>

            <label>
              Food instructions / notes
              <input
                type="text"
                value={form.foodNote}
                onChange={(e) => setForm({ ...form, foodNote: e.target.value })}
                placeholder="e.g. With breakfast"
              />
            </label>

            {message && <p className="person-a-message">{message}</p>}

            <button className="btn primary sm" type="submit">
              <Save size={15} /> Save medicine
            </button>
          </form>
        </div>
      )}
    </section>
  )
}
