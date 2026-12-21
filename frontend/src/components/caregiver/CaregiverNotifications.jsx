import { useEffect, useState, useCallback } from 'react'
import { Bell, Check } from 'lucide-react'
import {
  fetchCaregiverNotificationsApi,
  markCaregiverNotificationReadApi,
} from '../../utils/caregiverApiClient.js'
import {
  CaregiverLoading,
  CaregiverError,
  CaregiverEmpty,
} from './CaregiverStateBanner.jsx'

const TYPE_LABELS = {
  dose_reminder: 'Upcoming dose',
  missed_dose: 'Missed dose',
  caregiver_invite: 'Invitation update',
  safety_alert: 'Safety alert',
  refill_reminder: 'Refill reminder',
  system: 'System update',
}

export default function CaregiverNotifications() {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const loadNotifications = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchCaregiverNotificationsApi()
      setNotifications(data?.notifications || [])
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadNotifications()
  }, [loadNotifications])

  const markRead = async (id) => {
    try {
      await markCaregiverNotificationReadApi(id)
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, deliveryStatus: 'read' } : n))
      )
    } catch {
      // ignore transient error
    }
  }

  return (
    <section className="person-a-section" id="caregiver-notifications">
      <div className="person-a-heading">
        <div>
          <span className="eyebrow">Caregiver Portal</span>
          <h2>Notifications</h2>
          <p>Upcoming dose alerts, missed-dose check-ins, and invitation updates.</p>
        </div>
      </div>

      {loading && <CaregiverLoading label="Loading notifications..." />}
      {!loading && error && <CaregiverError error={error} />}

      {!loading && !error && (
        notifications.length === 0 ? (
          <CaregiverEmpty message="No notifications yet." />
        ) : (
          <div className="person-a-card">
            <div className="dose-history-list">
              {notifications.map((n) => (
                <article className="dose-history-item" key={n.id}>
                  <div>
                    <h4>
                      <Bell size={14} style={{ marginRight: 6 }} />
                      {TYPE_LABELS[n.type] || n.type}
                    </h4>
                    <p>{n.message}</p>
                    <small>{new Date(n.createdAt).toLocaleString()}</small>
                  </div>
                  <div className="medicine-actions">
                    <span className={`medicine-status ${n.deliveryStatus === 'read' ? 'taken' : 'pending'}`}>
                      {n.deliveryStatus}
                    </span>
                    {n.deliveryStatus !== 'read' && (
                      <button className="btn ghost sm" onClick={() => markRead(n.id)}>
                        <Check size={14} /> Mark read
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        )
      )}
    </section>
  )
}
