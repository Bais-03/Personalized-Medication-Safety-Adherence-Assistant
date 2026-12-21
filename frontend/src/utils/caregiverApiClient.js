import { authFetch } from './apiClient.js'

// Patient-side caregiver invitations & permissions (/api/caregivers)
export const inviteCaregiverApi = (payload) =>
  authFetch('/api/caregivers/invite', { method: 'POST', body: payload })

export const updateCaregiverPermissionsApi = (relationshipId, payload) =>
  authFetch(`/api/caregivers/relationships/${relationshipId}/permissions`, {
    method: 'PATCH',
    body: payload,
  })

export const revokeCaregiverRelationshipApi = (relationshipId) =>
  authFetch(`/api/caregivers/relationships/${relationshipId}`, { method: 'DELETE' })

// Caregiver invitations & relationships (/api/caregivers)
export const fetchCaregiverInvitationsApi = () =>
  authFetch('/api/caregivers/invitations')

export const acceptCaregiverInvitationApi = (id) =>
  authFetch(`/api/caregivers/invitations/${id}/accept`, { method: 'PATCH' })

export const rejectCaregiverInvitationApi = (id) =>
  authFetch(`/api/caregivers/invitations/${id}/reject`, { method: 'PATCH' })

export const fetchConnectedPatientsApi = () =>
  authFetch('/api/caregivers/connected-patients')

export const disconnectPatientRelationshipApi = (relationshipId) =>
  authFetch(`/api/caregivers/relationships/${relationshipId}`, { method: 'DELETE' })

// Caregiver dashboard & patient monitoring (/api/caregiver-portal)
export const fetchCaregiverDashboardApi = () =>
  authFetch('/api/caregiver-portal/dashboard')

export const fetchCaregiverPatientOverviewApi = (patientId) =>
  authFetch(`/api/caregiver-portal/patients/${patientId}/overview`)

export const fetchCaregiverPatientMedicationsApi = (patientId, page = 1, limit = 20) =>
  authFetch(`/api/caregiver-portal/patients/${patientId}/medications?page=${page}&limit=${limit}`)

export const fetchCaregiverPatientScheduleApi = (patientId, page = 1, limit = 20) =>
  authFetch(`/api/caregiver-portal/patients/${patientId}/schedule?page=${page}&limit=${limit}`)

export const fetchCaregiverPatientDosesApi = (patientId, date, page = 1, limit = 20) => {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) })
  if (date) params.set('date', date)
  return authFetch(`/api/caregiver-portal/patients/${patientId}/doses?${params.toString()}`)
}

export const fetchCaregiverPatientSafetyAlertsApi = (patientId, page = 1, limit = 20) =>
  authFetch(`/api/caregiver-portal/patients/${patientId}/safety-alerts?page=${page}&limit=${limit}`)

export const fetchCaregiverPatientAdherenceApi = (patientId) =>
  authFetch(`/api/caregiver-portal/patients/${patientId}/adherence`)

export const fetchCaregiverNotificationsApi = (page = 1, limit = 20) =>
  authFetch(`/api/caregiver-portal/notifications?page=${page}&limit=${limit}`)

export const markCaregiverNotificationReadApi = (notificationId) =>
  authFetch(`/api/caregiver-portal/notifications/${notificationId}/read`, { method: 'PATCH' })
