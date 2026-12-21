import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Users,
  Clock,
  AlertCircle,
  CheckCircle2,
  Bell,
  ArrowRight,
  Check,
  X,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext.jsx'
import {
  fetchCaregiverDashboardApi,
  fetchCaregiverInvitationsApi,
  acceptCaregiverInvitationApi,
  rejectCaregiverInvitationApi,
} from '../../utils/caregiverApiClient.js'
import {
  CaregiverLoading,
  CaregiverError,
  CaregiverEmpty,
} from './CaregiverStateBanner.jsx'

export default function CaregiverOverview() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [summary, setSummary] = useState(null)
  const [invitations, setInvitations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [message, setMessage] = useState('')

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [dashData, inviteData] = await Promise.all([
        fetchCaregiverDashboardApi(),
        fetchCaregiverInvitationsApi(),
      ])
      setSummary(dashData)
      setInvitations(
        (inviteData?.invitations || []).filter((i) => i.invitationStatus === 'pending')
      )
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData, user?.id])

  const handleAccept = async (id) => {
    try {
      await acceptCaregiverInvitationApi(id)
      setMessage('Invitation accepted. You can now monitor permitted patient details.')
      await loadData()
    } catch (err) {
      setMessage(err.message || 'Could not accept invitation.')
    }
  }

  const handleReject = async (id) => {
    try {
      await rejectCaregiverInvitationApi(id)
      setMessage('Invitation rejected.')
      await loadData()
    } catch (err) {
      setMessage(err.message || 'Could not reject invitation.')
    }
  }

  if (loading) {
    return (
      <section className="person-a-section">
        <CaregiverLoading label="Loading caregiver dashboard..." />
      </section>
    )
  }

  if (error) {
    return (
      <section className="person-a-section">
        <CaregiverError error={error} />
      </section>
    )
  }

  const patients = summary?.patients || []

  return (
    <section className="person-a-section" id="caregiver-overview">
      <div className="person-a-heading">
        <div>
          <span className="eyebrow">Caregiver Portal · {user?.name}</span>
          <h2>Caregiver Dashboard</h2>
          <p>Monitor connected patients based on their granted sharing permissions.</p>
        </div>
      </div>

      <div className="person-a-stats">
        <div className="person-a-card">
          <Users size={20} />
          <strong>{summary?.connectedPatients ?? 0}</strong>
          <span>Connected patients</span>
        </div>
        <div className="person-a-card">
          <Clock size={20} />
          <strong>{summary?.upcomingDoses ?? 0}</strong>
          <span>Upcoming doses</span>
        </div>
        <div className="person-a-card">
          <AlertCircle size={20} />
          <strong>{summary?.missedDoses ?? 0}</strong>
          <span>Missed doses</span>
        </div>
        <div className="person-a-card">
          <CheckCircle2 size={20} />
          <strong>{summary?.takenDoses ?? 0}</strong>
          <span>Taken doses</span>
        </div>
        <div className="person-a-card">
          <Bell size={20} />
          <strong>{summary?.unreadNotifications ?? 0}</strong>
          <span>Unread notifications</span>
        </div>
      </div>

      {message && (
        <p className="person-a-message" role="status">
          {message}
        </p>
      )}

      {invitations.length > 0 && (
        <div className="person-a-card">
          <div className="person-a-card-heading">
            <h3>Pending invitations</h3>
            <span className="count">{invitations.length}</span>
          </div>
          <div className="medicine-list">
            {invitations.map((inv) => (
              <article className="medicine-item" key={inv.id}>
                <div className="medicine-info">
                  <h4>{inv.patientName || 'Patient'}</h4>
                  <p>Relationship: {inv.relationship}</p>
                  <span className="medicine-status pending">Pending</span>
                </div>
                <div className="medicine-actions">
                  <button
                    className="btn primary sm"
                    onClick={() => handleAccept(inv.id)}
                  >
                    <Check size={14} /> Accept
                  </button>
                  <button
                    className="btn ghost sm"
                    onClick={() => handleReject(inv.id)}
                  >
                    <X size={14} /> Reject
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      <div className="person-a-card">
        <div className="person-a-card-heading">
          <h3><Users size={18} /> Connected patients</h3>
          <span className="count">{patients.length}</span>
        </div>

        {patients.length === 0 ? (
          <CaregiverEmpty message="No connected patients yet. Accept an invitation from a patient to start monitoring." />
        ) : (
          <div className="medicine-list">
            {patients.map((p) => (
              <article className="medicine-item" key={p.patientId}>
                <div className="medicine-info">
                  <h4>{p.patientName}</h4>
                  <p>Relationship: {p.relationship}</p>
                  <small>
                    {p.todaySummary?.taken !== null
                      ? `Today: ${p.todaySummary.taken} taken · ${p.todaySummary.missed ?? 0} missed · ${p.todaySummary.upcoming ?? 0} upcoming`
                      : 'Dose status sharing is disabled by patient'}
                  </small>
                </div>
                <div className="medicine-actions">
                  <button
                    className="btn primary sm"
                    onClick={() => navigate(`/dashboard/caregiver/patients/${p.patientId}`)}
                  >
                    Open patient <ArrowRight size={14} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
