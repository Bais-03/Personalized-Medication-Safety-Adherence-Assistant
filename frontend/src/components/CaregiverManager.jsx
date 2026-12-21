import { useEffect, useState } from 'react'
import {
  Users,
  UserPlus,
  Save,
  Trash2,
  Bell,
  ShieldCheck,
} from 'lucide-react'
import { DEFAULT_PATIENT_ID } from '../data/demoPatients.js'
import { loadPatients, savePatients } from '../utils/demoStorage.js'
import { useAuth } from '../context/AuthContext.jsx'
import {
  fetchCaregiverApi,
  saveCaregiverApi,
  toggleCaregiverApi,
  deleteCaregiverApi,
} from '../utils/apiClient.js'

const EMPTY_CAREGIVER = {
  name: '',
  relation: '',
  email: '',
  enabled: true,
  notifyAfterMinutes: 30,
  shareAdherence: true,
  shareMissedDose: true,
}

export default function CaregiverManager({
  patientId = DEFAULT_PATIENT_ID,
}) {
  const { user } = useAuth()
  const isAuthenticated = Boolean(user)

  const [patients, setPatients] = useState([])
  const [authCaregiver, setAuthCaregiver] = useState(null)
  const [loading, setLoading] = useState(isAuthenticated)
  const [form, setForm] = useState(EMPTY_CAREGIVER)
  const [message, setMessage] = useState('')
  const [showForm, setShowForm] = useState(false)

  useEffect(() => {
    let active = true
    if (isAuthenticated) {
      setLoading(true)
      fetchCaregiverApi()
        .then((data) => {
          if (!active) return
          const cg = data?.caregiver || null
          setAuthCaregiver(cg)
          setForm(cg ? { ...EMPTY_CAREGIVER, ...cg } : EMPTY_CAREGIVER)
        })
        .catch((err) => {
          if (active) setMessage(err.message || 'Could not load caregiver details.')
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    } else {
      const data = loadPatients()
      setPatients(data)
      const patient = data.find((item) => item.id === patientId)
      if (patient?.caregiver) {
        setForm({ ...EMPTY_CAREGIVER, ...patient.caregiver })
      }
      setLoading(false)
    }
    return () => {
      active = false
    }
  }, [isAuthenticated, user?.id, patientId])

  const demoPatient = patients.find((item) => item.id === patientId)
  const caregiver = isAuthenticated ? authCaregiver : demoPatient?.caregiver

  const persistDemoCaregiver = (caregiverData) => {
    const updatedPatients = patients.map((item) =>
      item.id === patientId
        ? { ...item, caregiver: caregiverData }
        : item
    )

    savePatients(updatedPatients)
    setPatients(updatedPatients)
  }

  const updateField = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }))
  }

  const saveCaregiver = async (event) => {
    event.preventDefault()

    if (!form.name.trim() || !form.email.trim() || !form.relation.trim()) {
      setMessage('Please complete the name, email, and relationship fields.')
      return
    }

    const emailValid = /^\S+@\S+\.\S+$/.test(form.email.trim())

    if (!emailValid) {
      setMessage('Please enter a valid email address.')
      return
    }

    const caregiverData = {
      ...form,
      name: form.name.trim(),
      email: form.email.trim(),
      relation: form.relation.trim(),
    }

    if (isAuthenticated) {
      try {
        const res = await saveCaregiverApi(caregiverData)
        setAuthCaregiver(res.caregiver)
        setForm({ ...EMPTY_CAREGIVER, ...res.caregiver })
        setShowForm(false)
        setMessage('Caregiver saved successfully.')
      } catch (err) {
        setMessage(err.message || 'Could not save caregiver.')
      }
      return
    }

    persistDemoCaregiver(caregiverData)
    setShowForm(false)
    setMessage('Caregiver saved. Demo invitation recorded successfully.')
  }

  const toggleAccess = async () => {
    if (!caregiver) return

    if (isAuthenticated) {
      try {
        const res = await toggleCaregiverApi()
        setAuthCaregiver(res.caregiver)
        setForm({ ...EMPTY_CAREGIVER, ...res.caregiver })
        setMessage(
          res.caregiver.enabled
            ? 'Caregiver access enabled.'
            : 'Caregiver access paused.'
        )
      } catch (err) {
        setMessage(err.message || 'Could not update caregiver access.')
      }
      return
    }

    const updated = {
      ...caregiver,
      enabled: !caregiver.enabled,
    }

    persistDemoCaregiver(updated)
    setForm({ ...EMPTY_CAREGIVER, ...updated })
    setMessage(
      updated.enabled
        ? 'Caregiver access enabled.'
        : 'Caregiver access paused.'
    )
  }

  const removeCaregiver = async () => {
    if (!caregiver) return

    if (isAuthenticated) {
      try {
        await deleteCaregiverApi()
        setAuthCaregiver(null)
        setForm(EMPTY_CAREGIVER)
        setShowForm(false)
        setMessage('Caregiver removed.')
      } catch (err) {
        setMessage(err.message || 'Could not remove caregiver.')
      }
      return
    }

    persistDemoCaregiver(null)
    setForm(EMPTY_CAREGIVER)
    setShowForm(false)
    setMessage('Caregiver removed from this demo patient.')
  }

  if (loading || (!isAuthenticated && !demoPatient)) {
    return (
      <section className="person-a-section">
        <p>Loading caregiver information...</p>
      </section>
    )
  }

  return (
    <section className="person-a-section" id="caregiver-manager">
      <div className="person-a-heading">
        <div>
          <span className="eyebrow">Person A · Caregiver support</span>
          <h2>Caregiver Manager</h2>
          <p>Manage caregiver access and choose what information is shared.</p>
        </div>

        <button
          className="btn primary sm"
          onClick={() => {
            setForm(caregiver
              ? { ...EMPTY_CAREGIVER, ...caregiver }
              : EMPTY_CAREGIVER
            )
            setShowForm(true)
            setMessage('')
          }}
        >
          <UserPlus size={16} />
          {caregiver ? 'Edit caregiver' : 'Add caregiver'}
        </button>
      </div>

      <div className="person-a-card">
        <div className="person-a-card-heading">
          <h3><Users size={18} /> Caregiver details</h3>
          {caregiver && (
            <span className={`medicine-status ${caregiver.enabled ? 'active' : 'paused'}`}>
              {caregiver.enabled ? 'Access enabled' : 'Access paused'}
            </span>
          )}
        </div>

        {!caregiver ? (
          <p className="empty">No caregiver has been added yet.</p>
        ) : (
          <>
            <div className="caregiver-profile">
              <div className="caregiver-avatar">
                {caregiver.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <h4>{caregiver.name}</h4>
                <p>{caregiver.relation}</p>
                <small>{caregiver.email}</small>
              </div>
            </div>

            <div className="caregiver-settings">
              <div>
                <Bell size={17} />
                <span>Notify after a missed dose</span>
                <strong>{caregiver.notifyAfterMinutes} minutes</strong>
              </div>

              <div>
                <ShieldCheck size={17} />
                <span>Adherence updates</span>
                <strong>{caregiver.shareAdherence ? 'Shared' : 'Not shared'}</strong>
              </div>

              <div>
                <Bell size={17} />
                <span>Missed-dose updates</span>
                <strong>{caregiver.shareMissedDose ? 'Shared' : 'Not shared'}</strong>
              </div>
            </div>

            <div className="medicine-actions">
              <button className="btn ghost sm" onClick={toggleAccess}>
                {caregiver.enabled ? 'Pause access' : 'Enable access'}
              </button>

              <button className="btn ghost sm" onClick={removeCaregiver}>
                <Trash2 size={14} /> Remove caregiver
              </button>
            </div>
          </>
        )}
      </div>

      {showForm && (
        <div className="person-a-card caregiver-form-card">
          <div className="person-a-card-heading">
            <h3>{caregiver ? 'Edit caregiver details' : 'Invite a caregiver'}</h3>
            <button
              className="icon-btn"
              onClick={() => setShowForm(false)}
              aria-label="Close form"
            >
              ×
            </button>
          </div>

          <form onSubmit={saveCaregiver}>
            <label>
              Caregiver full name
              <input
                value={form.name}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder="Enter caregiver name"
                required
              />
            </label>

            <label>
              Email address
              <input
                type="email"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                placeholder="caregiver@example.com"
                required
              />
            </label>

            <label>
              Relationship with patient
              <input
                value={form.relation}
                onChange={(e) => updateField('relation', e.target.value)}
                placeholder="e.g. Son, Daughter, Spouse"
                required
              />
            </label>

            <label>
              Notify caregiver after
              <select
                value={form.notifyAfterMinutes}
                onChange={(e) =>
                  updateField('notifyAfterMinutes', Number(e.target.value))
                }
              >
                <option value={5}>5 minutes</option>
                <option value={15}>15 minutes</option>
                <option value={30}>30 minutes</option>
                <option value={60}>60 minutes</option>
                <option value={120}>120 minutes</option>
              </select>
            </label>

            <div className="caregiver-sharing">
              <h4>Information sharing permissions</h4>

              <label>
                <input
                  type="checkbox"
                  checked={form.shareAdherence}
                  onChange={(e) =>
                    updateField('shareAdherence', e.target.checked)
                  }
                />
                Share medication adherence updates
              </label>

              <label>
                <input
                  type="checkbox"
                  checked={form.shareMissedDose}
                  onChange={(e) =>
                    updateField('shareMissedDose', e.target.checked)
                  }
                />
                Share missed-dose updates
              </label>
            </div>

            <label className="caregiver-access-toggle">
              <input
                type="checkbox"
                checked={form.enabled}
                onChange={(e) => updateField('enabled', e.target.checked)}
              />
              Enable caregiver access
            </label>

            <button className="btn primary sm" type="submit">
              <Save size={15} />
              Save caregiver
            </button>
          </form>
        </div>
      )}

      {message && (
        <p className="person-a-message" role="status">
          {message}
        </p>
      )}

      <p className="person-a-note">
        {isAuthenticated
          ? 'Caregiver preferences are saved to your MediSync account.'
          : 'Demo only: caregiver invitations and notifications are simulated. No email or real notification is sent.'}
      </p>
    </section>
  )
}
