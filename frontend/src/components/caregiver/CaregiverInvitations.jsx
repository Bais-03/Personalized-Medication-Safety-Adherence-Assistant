import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Mail, Check, X, Users, ArrowRight } from 'lucide-react'
import {
  fetchCaregiverInvitationsApi,
  fetchConnectedPatientsApi,
  acceptCaregiverInvitationApi,
  rejectCaregiverInvitationApi,
} from '../../utils/caregiverApiClient.js'
import {
  CaregiverLoading,
  CaregiverError,
  CaregiverEmpty,
} from './CaregiverStateBanner.jsx'

const STATUS_CLASS = {
  accepted: 'active',
  pending: 'pending',
  rejected: 'missed',
  revoked: 'paused',
}

export default function CaregiverInvitations() {
  const navigate = useNavigate()
  const [invitations, setInvitations] = useState([])
  const [connected, setConnected] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [message, setMessage] = useState('')
  const [busyId, setBusyId] = useState(null)

  const loadAll = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [invRes, connRes] = await Promise.all([
        fetchCaregiverInvitationsApi(),
        fetchConnectedPatientsApi(),
      ])
      setInvitations(invRes?.invitations || [])
      setConnected(connRes?.patients || [])
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const handleAccept = async (id) => {
    setBusyId(id)
    setMessage('')
    try {
      await acceptCaregiverInvitationApi(id)
      setMessage('Invitation accepted. Patient added to your connected patients.')
      await loadAll()
    } catch (err) {
      setMessage(err.message || 'Could not accept invitation.')
    } finally {
      setBusyId(null)
    }
  }

  const handleReject = async (id) => {
    setBusyId(id)
    setMessage('')
    try {
      await rejectCaregiverInvitationApi(id)
      setMessage('Invitation rejected.')
      await loadAll()
    } catch (err) {
      setMessage(err.message || 'Could not reject invitation.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section className="person-a-section" id="caregiver-invitations">
      <div className="person-a-heading">
        <div>
          <span className="eyebrow">Caregiver Portal</span>
          <h2>Invitations</h2>
          <p>Review invitations from patients and manage your connections.</p>
        </div>
      </div>

      {message && (
        <p className="person-a-message" role="status">
          {message}
        </p>
      )}

      {loading && <CaregiverLoading label="Loading invitations..." />}
      {!loading && error && <CaregiverError error={error} />}

      {!loading && !error && (
        <>
          <div className="person-a-card">
            <div className="person-a-card-heading">
              <h3><Mail size={18} /> Received invitations</h3>
              <span className="count">{invitations.length}</span>
            </div>

            {invitations.length === 0 ? (
              <CaregiverEmpty message="You have not received any caregiver invitations yet." />
            ) : (
              <div className="medicine-list">
                {invitations.map((inv) => (
                  <article className="medicine-item" key={inv.id}>
                    <div className="medicine-info">
                      <h4>{inv.patientName || 'Patient'}</h4>
                      <p>Relationship: {inv.relationship}</p>
                      <span className={`medicine-status ${STATUS_CLASS[inv.invitationStatus] || 'pending'}`}>
                        {inv.invitationStatus}
                      </span>
                    </div>

                    <div className="medicine-actions">
                      {inv.invitationStatus === 'pending' && (
                        <>
                          <button
                            className="btn primary sm"
                            disabled={busyId === inv.id}
                            onClick={() => handleAccept(inv.id)}
                          >
                            <Check size={14} /> Accept
                          </button>
                          <button
                            className="btn ghost sm"
                            disabled={busyId === inv.id}
                            onClick={() => handleReject(inv.id)}
                          >
                            <X size={14} /> Reject
                          </button>
                        </>
                      )}
                      {inv.invitationStatus === 'accepted' && (
                        <button
                          className="btn ghost sm"
                          onClick={() => navigate(`/dashboard/caregiver/patients/${inv.patientId}`)}
                        >
                          Open patient <ArrowRight size={14} />
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          <div className="person-a-card">
            <div className="person-a-card-heading">
              <h3><Users size={18} /> Connected patients</h3>
              <span className="count">{connected.length}</span>
            </div>

            {connected.length === 0 ? (
              <p className="empty">Accept an invitation above to connect with a patient.</p>
            ) : (
              <div className="medicine-list">
                {connected.map((p) => (
                  <article className="medicine-item" key={p.id}>
                    <div className="medicine-info">
                      <h4>{p.patientName || 'Patient'}</h4>
                      <p>Relationship: {p.relationship}</p>
                    </div>
                    <div className="medicine-actions">
                      <button
                        className="btn primary sm"
                        onClick={() => navigate(`/dashboard/caregiver/patients/${p.patientId}`)}
                      >
                        View dashboard <ArrowRight size={14} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  )
}
