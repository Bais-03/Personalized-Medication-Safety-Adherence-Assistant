import { useEffect, useState, useCallback } from 'react'
import {
  Users,
  UserPlus,
  Save,
  Trash2,
  Bell,
  ShieldCheck,
  AlertTriangle,
  X,
} from 'lucide-react'
import { DEFAULT_PATIENT_ID } from '../data/demoPatients.js'
import { loadPatients, savePatients } from '../utils/demoStorage.js'
import { useAuth } from '../context/AuthContext.jsx'
import {
  fetchCaregiverInvitationsApi,
  inviteCaregiverApi,
  updateCaregiverPermissionsApi,
  revokeCaregiverRelationshipApi,
} from '../utils/caregiverApiClient.js'

const PERMISSION_OPTIONS = [
  { key: 'viewMedicationList', label: 'View medication list' },
  { key: 'viewMedicationSchedule', label: 'View medication schedule' },
  { key: 'viewDoseStatus', label: 'View dose status' },
  { key: 'viewSafetyAlerts', label: 'View safety alerts' },
  { key: 'viewAdherenceReports', label: 'View adherence reports' },
  { key: 'receiveUpcomingDoseNotifications', label: 'Receive upcoming-dose notifications' },
  { key: 'receiveMissedDoseNotifications', label: 'Receive missed-dose notifications' },
]

const DEFAULT_PERMISSIONS = {
  viewMedicationList: true,
  viewMedicationSchedule: true,
  viewDoseStatus: true,
  viewSafetyAlerts: false,
  viewAdherenceReports: true,
  receiveUpcomingDoseNotifications: true,
  receiveMissedDoseNotifications: true,
}

const EMPTY_INVITE_FORM = {
  email: '',
  relationship: 'child',
  notifyAfterMinutes: 30,
  permissions: { ...DEFAULT_PERMISSIONS },
}

const EMPTY_DEMO_CAREGIVER = {
  name: '',
  relation: '',
  email: '',
  enabled: true,
  notifyAfterMinutes: 30,
  shareAdherence: true,
  shareMissedDose: true,
}

const STATUS_CLASS = {
  accepted: 'active',
  pending: 'pending',
  rejected: 'missed',
  revoked: 'paused',
}

export default function CaregiverManager({
  patientId = DEFAULT_PATIENT_ID,
}) {
  const { user } = useAuth()
  const isAuthenticated = Boolean(user)

  // Authenticated patient state (multi-caregiver)
  const [relationships, setRelationships] = useState([])
  const [inviteForm, setInviteForm] = useState(EMPTY_INVITE_FORM)
  const [revokeTarget, setRevokeTarget] = useState(null)
  const [savingId, setSavingId] = useState(null)

  // Demo mode state
  const [patients, setPatients] = useState([])
  const [demoForm, setDemoForm] = useState(EMPTY_DEMO_CAREGIVER)

  const [loading, setLoading] = useState(isAuthenticated)
  const [message, setMessage] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [showForm, setShowForm] = useState(false)

  const loadAuthenticatedRelationships = useCallback(async () => {
    if (!isAuthenticated) return
    setLoading(true)
    setErrorMsg('')
    try {
      const data = await fetchCaregiverInvitationsApi()
      setRelationships(data?.invitations || [])
    } catch (err) {
      setErrorMsg(err.message || 'Could not load caregiver relationships.')
    } finally {
      setLoading(false)
    }
  }, [isAuthenticated])

  useEffect(() => {
    if (isAuthenticated) {
      loadAuthenticatedRelationships()
    } else {
      const data = loadPatients()
      setPatients(data)
      const patient = data.find((item) => item.id === patientId)
      if (patient?.caregiver) {
        setDemoForm({ ...EMPTY_DEMO_CAREGIVER, ...patient.caregiver })
      }
      setLoading(false)
    }
  }, [isAuthenticated, user?.id, patientId, loadAuthenticatedRelationships])

  const sendInvite = async (event) => {
    event.preventDefault()
    setMessage('')
    setErrorMsg('')

    const email = inviteForm.email.trim().toLowerCase()
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setErrorMsg('Please enter a valid caregiver email address.')
      return
    }

    try {
      const res = await inviteCaregiverApi({
        email,
        relationship: inviteForm.relationship,
        notifyAfterMinutes: Number(inviteForm.notifyAfterMinutes),
        permissions: inviteForm.permissions,
      })
      setRelationships((prev) => [res.relationship, ...prev])
      setInviteForm(EMPTY_INVITE_FORM)
      setShowForm(false)
      setMessage('Caregiver invitation sent. Access remains pending until accepted.')
    } catch (err) {
      setErrorMsg(err.message || 'Could not send caregiver invitation.')
    }
  }

  const togglePermission = async (rel, permKey) => {
    setMessage('')
    setErrorMsg('')
    const currentValue = Boolean(rel.permissions?.[permKey])
    const nextValue = !currentValue
    setSavingId(rel.id)

    try {
      const res = await updateCaregiverPermissionsApi(rel.id, {
        permissions: { [permKey]: nextValue },
      })
      setRelationships((prev) =>
        prev.map((item) => (item.id === rel.id ? res.relationship : item))
      )
      setMessage('Caregiver permissions updated.')
    } catch (err) {
      setErrorMsg(err.message || 'Could not update permission.')
    } finally {
      setSavingId(null)
    }
  }

  const confirmRevoke = async () => {
    if (!revokeTarget) return
    setMessage('')
    setErrorMsg('')
    setSavingId(revokeTarget.id)

    try {
      const res = await revokeCaregiverRelationshipApi(revokeTarget.id)
      setRelationships((prev) =>
        prev.map((item) => (item.id === revokeTarget.id ? res.relationship : item))
      )
      setMessage(`Access revoked for ${revokeTarget.name || revokeTarget.email}.`)
      setRevokeTarget(null)
    } catch (err) {
      setErrorMsg(err.message || 'Could not revoke caregiver access.')
    } finally {
      setSavingId(null)
    }
  }

  // Demo mode handlers
  const demoPatient = patients.find((item) => item.id === patientId)
  const demoCaregiver = demoPatient?.caregiver

  const persistDemoCaregiver = (caregiverData) => {
    const updatedPatients = patients.map((item) =>
      item.id === patientId ? { ...item, caregiver: caregiverData } : item
    )
    savePatients(updatedPatients)
    setPatients(updatedPatients)
  }

  const saveDemoCaregiver = (event) => {
    event.preventDefault()
    if (!demoForm.name.trim() || !demoForm.email.trim() || !demoForm.relation.trim()) {
      setMessage('Please complete the name, email, and relationship fields.')
      return
    }
    if (!/^\S+@\S+\.\S+$/.test(demoForm.email.trim())) {
      setMessage('Please enter a valid email address.')
      return
    }
    persistDemoCaregiver({
      ...demoForm,
      name: demoForm.name.trim(),
      email: demoForm.email.trim(),
      relation: demoForm.relation.trim(),
    })
    setShowForm(false)
    setMessage('Caregiver saved. Demo invitation recorded successfully.')
  }

  if (loading || (!isAuthenticated && !demoPatient)) {
    return (
      <section className="person-a-section">
        <p>Loading caregiver information...</p>
      </section>
    )
  }

  // Authenticated Patient UI
  if (isAuthenticated) {
    return (
      <section className="person-a-section" id="caregiver-manager">
        <div className="person-a-heading">
          <div>
            <span className="eyebrow">Care Circle · Access control</span>
            <h2>Manage Caregivers</h2>
            <p>Invite caregivers by their registered email and control exactly what they can view.</p>
          </div>

          <button
            className="btn primary sm"
            onClick={() => {
              setShowForm((s) => !s)
              setMessage('')
              setErrorMsg('')
            }}
          >
            <UserPlus size={16} /> Invite caregiver
          </button>
        </div>

        {message && (
          <p className="person-a-message" role="status">
            {message}
          </p>
        )}
        {errorMsg && (
          <div className="alert crit" role="alert">
            <AlertTriangle size={18} />
            <div><b>Error</b><p>{errorMsg}</p></div>
          </div>
        )}

        {showForm && (
          <div className="person-a-card caregiver-form-card">
            <div className="person-a-card-heading">
              <h3>Invite a registered caregiver</h3>
              <button
                className="icon-btn"
                onClick={() => setShowForm(false)}
                aria-label="Close form"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={sendInvite}>
              <label>
                Caregiver registered email
                <input
                  type="email"
                  value={inviteForm.email}
                  onChange={(e) => setInviteForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="caregiver@example.com"
                  required
                />
              </label>

              <label>
                Relationship
                <select
                  value={inviteForm.relationship}
                  onChange={(e) => setInviteForm((f) => ({ ...f, relationship: e.target.value }))}
                >
                  <option value="parent">Parent</option>
                  <option value="child">Child</option>
                  <option value="spouse">Spouse</option>
                  <option value="relative">Relative</option>
                  <option value="other">Other</option>
                </select>
              </label>

              <label>
                Notify caregiver after missed dose
                <select
                  value={inviteForm.notifyAfterMinutes}
                  onChange={(e) =>
                    setInviteForm((f) => ({ ...f, notifyAfterMinutes: Number(e.target.value) }))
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
                <h4>Initial sharing permissions</h4>
                {PERMISSION_OPTIONS.map((opt) => (
                  <label key={opt.key}>
                    <input
                      type="checkbox"
                      checked={Boolean(inviteForm.permissions[opt.key])}
                      onChange={(e) =>
                        setInviteForm((f) => ({
                          ...f,
                          permissions: { ...f.permissions, [opt.key]: e.target.checked },
                        }))
                      }
                    />
                    {opt.label}
                  </label>
                ))}
              </div>

              <button className="btn primary sm" type="submit">
                <Save size={15} /> Send invitation
              </button>
            </form>
          </div>
        )}

        <div className="person-a-card">
          <div className="person-a-card-heading">
            <h3><Users size={18} /> Caregiver invitations &amp; relationships</h3>
            <span className="count">{relationships.length}</span>
          </div>

          {relationships.length === 0 ? (
            <p className="empty">No caregivers invited yet. Click &ldquo;Invite caregiver&rdquo; to add one.</p>
          ) : (
            <div className="medicine-list">
              {relationships.map((rel) => {
                const canManage = rel.invitationStatus === 'pending' || rel.invitationStatus === 'accepted'
                return (
                  <article className="person-a-card" key={rel.id} style={{ marginBottom: 14 }}>
                    <div className="person-a-card-heading">
                      <div className="caregiver-profile">
                        <div className="caregiver-avatar">
                          {(rel.name || rel.email).charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <h4>{rel.name || rel.email}</h4>
                          <p>{rel.relationship} · {rel.email}</p>
                        </div>
                      </div>
                      <span className={`medicine-status ${STATUS_CLASS[rel.invitationStatus] || 'pending'}`}>
                        {rel.invitationStatus}
                      </span>
                    </div>

                    {canManage && (
                      <>
                        <div className="caregiver-sharing" style={{ marginTop: 12 }}>
                          <h4>Permissions</h4>
                          {PERMISSION_OPTIONS.map((opt) => (
                            <label key={opt.key}>
                              <input
                                type="checkbox"
                                checked={Boolean(rel.permissions?.[opt.key])}
                                disabled={savingId === rel.id}
                                onChange={() => togglePermission(rel, opt.key)}
                              />
                              {opt.label}
                            </label>
                          ))}
                        </div>

                        <div className="medicine-actions" style={{ marginTop: 12 }}>
                          <button
                            className="btn ghost sm"
                            disabled={savingId === rel.id}
                            onClick={() => setRevokeTarget(rel)}
                          >
                            <Trash2 size={14} /> Revoke access
                          </button>
                        </div>
                      </>
                    )}

                    {rel.invitationStatus === 'revoked' && (
                      <small className="muted-p">
                        Access was revoked{rel.revokedAt ? ` on ${new Date(rel.revokedAt).toLocaleDateString()}` : ''}. This caregiver can no longer view your information.
                      </small>
                    )}
                  </article>
                )
              })}
            </div>
          )}
        </div>

        {revokeTarget && (
          <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && setRevokeTarget(null)}>
            <div className="modal" role="dialog" aria-modal="true" aria-labelledby="revoke-title" style={{ maxWidth: 480 }}>
              <div className="modal-main" style={{ width: '100%' }}>
                <button className="icon-btn x" onClick={() => setRevokeTarget(null)} aria-label="Close">
                  <X size={18} />
                </button>
                <h2 id="revoke-title">Revoke caregiver access?</h2>
                <p style={{ margin: '12px 0' }}>
                  Revoking access for <strong>{revokeTarget.name || revokeTarget.email}</strong> immediately
                  ends this relationship and removes all future access to your medications,
                  adherence reports, dose history, and safety alerts.
                </p>
                <div className="medicine-actions">
                  <button
                    className="btn primary sm"
                    onClick={confirmRevoke}
                    disabled={savingId === revokeTarget.id}
                  >
                    Confirm revoke
                  </button>
                  <button className="btn ghost sm" onClick={() => setRevokeTarget(null)}>
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    )
  }

  // Unauthenticated Demo UI (preserved)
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
            setDemoForm(demoCaregiver
              ? { ...EMPTY_DEMO_CAREGIVER, ...demoCaregiver }
              : EMPTY_DEMO_CAREGIVER
            )
            setShowForm(true)
            setMessage('')
          }}
        >
          <UserPlus size={16} />
          {demoCaregiver ? 'Edit caregiver' : 'Add caregiver'}
        </button>
      </div>

      <div className="person-a-card">
        <div className="person-a-card-heading">
          <h3><Users size={18} /> Caregiver details</h3>
          {demoCaregiver && (
            <span className={`medicine-status ${demoCaregiver.enabled ? 'active' : 'paused'}`}>
              {demoCaregiver.enabled ? 'Access enabled' : 'Access paused'}
            </span>
          )}
        </div>

        {!demoCaregiver ? (
          <p className="empty">No caregiver has been added yet.</p>
        ) : (
          <>
            <div className="caregiver-profile">
              <div className="caregiver-avatar">
                {demoCaregiver.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <h4>{demoCaregiver.name}</h4>
                <p>{demoCaregiver.relation}</p>
                <small>{demoCaregiver.email}</small>
              </div>
            </div>

            <div className="caregiver-settings">
              <div>
                <Bell size={17} />
                <span>Notify after a missed dose</span>
                <strong>{demoCaregiver.notifyAfterMinutes} minutes</strong>
              </div>

              <div>
                <ShieldCheck size={17} />
                <span>Adherence updates</span>
                <strong>{demoCaregiver.shareAdherence ? 'Shared' : 'Not shared'}</strong>
              </div>

              <div>
                <Bell size={17} />
                <span>Missed-dose updates</span>
                <strong>{demoCaregiver.shareMissedDose ? 'Shared' : 'Not shared'}</strong>
              </div>
            </div>

            <div className="medicine-actions">
              <button
                className="btn ghost sm"
                onClick={() => {
                  const updated = { ...demoCaregiver, enabled: !demoCaregiver.enabled }
                  persistDemoCaregiver(updated)
                  setDemoForm({ ...EMPTY_DEMO_CAREGIVER, ...updated })
                }}
              >
                {demoCaregiver.enabled ? 'Pause access' : 'Enable access'}
              </button>

              <button
                className="btn ghost sm"
                onClick={() => {
                  persistDemoCaregiver(null)
                  setDemoForm(EMPTY_DEMO_CAREGIVER)
                  setShowForm(false)
                }}
              >
                <Trash2 size={14} /> Remove caregiver
              </button>
            </div>
          </>
        )}
      </div>

      {showForm && (
        <div className="person-a-card caregiver-form-card">
          <div className="person-a-card-heading">
            <h3>{demoCaregiver ? 'Edit caregiver details' : 'Invite a caregiver'}</h3>
            <button
              className="icon-btn"
              onClick={() => setShowForm(false)}
              aria-label="Close form"
            >
              ×
            </button>
          </div>

          <form onSubmit={saveDemoCaregiver}>
            <label>
              Caregiver full name
              <input
                value={demoForm.name}
                onChange={(e) => setDemoForm((c) => ({ ...c, name: e.target.value }))}
                placeholder="Enter caregiver name"
                required
              />
            </label>

            <label>
              Email address
              <input
                type="email"
                value={demoForm.email}
                onChange={(e) => setDemoForm((c) => ({ ...c, email: e.target.value }))}
                placeholder="caregiver@example.com"
                required
              />
            </label>

            <label>
              Relationship with patient
              <input
                value={demoForm.relation}
                onChange={(e) => setDemoForm((c) => ({ ...c, relation: e.target.value }))}
                placeholder="e.g. Son, Daughter, Spouse"
                required
              />
            </label>

            <button className="btn primary sm" type="submit">
              <Save size={15} /> Save caregiver
            </button>
          </form>
        </div>
      )}

      {message && (
        <p className="person-a-message" role="status">
          {message}
        </p>
      )}
    </section>
  )
}
