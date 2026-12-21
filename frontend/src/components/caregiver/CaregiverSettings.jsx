import { useEffect, useState, useCallback } from 'react'
import { UserCheck, Trash2, Users } from 'lucide-react'
import { useAuth } from '../../context/AuthContext.jsx'
import {
  fetchConnectedPatientsApi,
  disconnectPatientRelationshipApi,
} from '../../utils/caregiverApiClient.js'
import {
  CaregiverLoading,
  CaregiverError,
  CaregiverEmpty,
} from './CaregiverStateBanner.jsx'

export default function CaregiverSettings() {
  const { user } = useAuth()
  const [patients, setPatients] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [message, setMessage] = useState('')

  const loadPatients = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchConnectedPatientsApi()
      setPatients(data?.patients || [])
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadPatients()
  }, [loadPatients])

  const handleDisconnect = async (relationshipId, patientName) => {
    try {
      await disconnectPatientRelationshipApi(relationshipId)
      setPatients((prev) => prev.filter((p) => p.id !== relationshipId))
      setMessage(`Disconnected from ${patientName || 'patient'}.`)
    } catch (err) {
      setMessage(err.message || 'Could not disconnect.')
    }
  }

  return (
    <section className="person-a-section" id="caregiver-settings">
      <div className="person-a-heading">
        <div>
          <span className="eyebrow">Caregiver Portal</span>
          <h2>Account &amp; Access Settings</h2>
          <p>Review your caregiver account details and connected patient permissions.</p>
        </div>
      </div>

      <div className="person-a-card">
        <h3><UserCheck size={18} /> Account details</h3>
        <div className="caregiver-settings">
          <div>
            <span>Full name</span>
            <strong>{user?.name}</strong>
          </div>
          <div>
            <span>Email</span>
            <strong>{user?.email}</strong>
          </div>
          <div>
            <span>Role</span>
            <strong>{user?.role}</strong>
          </div>
        </div>
      </div>

      {message && (
        <p className="person-a-message" role="status">
          {message}
        </p>
      )}

      {loading && <CaregiverLoading label="Loading connected patients..." />}
      {!loading && error && <CaregiverError error={error} />}

      {!loading && !error && (
        <div className="person-a-card">
          <h3><Users size={18} /> Connected patients &amp; permissions</h3>
          {patients.length === 0 ? (
            <CaregiverEmpty message="No active patient connections." />
          ) : (
            <div className="medicine-list">
              {patients.map((p) => {
                const perms = p.permissions || {}
                const grantedList = Object.entries(perms)
                  .filter(([, allowed]) => allowed)
                  .map(([key]) => key)
                return (
                  <article className="medicine-item" key={p.id}>
                    <div className="medicine-info">
                      <h4>{p.patientName || 'Patient'}</h4>
                      <p>Relationship: {p.relationship} · Status: {p.invitationStatus}</p>
                      <small>
                        Granted permissions: {grantedList.length ? grantedList.join(', ') : 'None'}
                      </small>
                    </div>
                    <div className="medicine-actions">
                      <button
                        className="btn ghost sm"
                        onClick={() => handleDisconnect(p.id, p.patientName)}
                      >
                        <Trash2 size={14} /> Disconnect
                      </button>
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
